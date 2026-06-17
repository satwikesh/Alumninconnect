import os
import re
import sys
import json
import base64
import pandas as pd
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from io import BytesIO
from pymongo import MongoClient
from dotenv import load_dotenv

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics.pairwise import cosine_similarity


# =====================================================
# LOAD BACKEND ENV
# =====================================================

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_ENV_PATH = os.path.join(CURRENT_DIR, "..", "backend", ".env")

load_dotenv(BACKEND_ENV_PATH)

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = "alumniconnect"


# =====================================================
# SAFE JSON RESPONSE
# =====================================================

def send_json_response(response):
    print(json.dumps(response, indent=2))
    sys.exit(0)


def send_error(message):
    print(json.dumps({
        "success": False,
        "message": message,
        "studentName": None,
        "assignedCluster": None,
        "recommendations": [],
        "finalSegmentedUsers": [],
        "clusterSummary": [],
        "graphs": {}
    }, indent=2))
    sys.exit(1)


# =====================================================
# FETCH PROFILES FROM MONGODB
# =====================================================

def fetch_profiles_from_mongodb():
    if not MONGO_URI:
        send_error("MONGO_URI not found. Please check backend/.env file.")

    try:
        client = MongoClient(MONGO_URI)
        db = client[DATABASE_NAME]
        profiles_collection = db["profiles"]

        profiles = list(profiles_collection.find({}))

        if not profiles:
            send_error("No profiles found in MongoDB profiles collection.")

        return profiles

    except Exception as error:
        send_error(f"MongoDB connection error: {str(error)}")


# =====================================================
# DATA CONVERSION HELPERS
# =====================================================

def list_to_text(value):
    if isinstance(value, list):
        return " ".join([str(item) for item in value])

    if value is None:
        return ""

    return str(value)


def projects_to_text(projects):
    if not isinstance(projects, list):
        return ""

    text_parts = []

    for project in projects:
        title = project.get("title", "")
        description = project.get("description", "")
        tech_stack = list_to_text(project.get("techStack", []))

        text_parts.append(f"{title} {description} {tech_stack}")

    return " ".join(text_parts)


def convert_profiles_to_dataframe(profiles):
    rows = []

    for profile in profiles:
        rows.append({
            "UserID": str(profile.get("_id", "")),
            "Name": profile.get("name", ""),
            "Email": profile.get("email", ""),
            "Role": profile.get("role", ""),
            "Identifier": profile.get("identifier", ""),
            "Branch": profile.get("branch", ""),
            "Year": profile.get("year", ""),
            "Batch": profile.get("batch", ""),
            "Domain": profile.get("domain", ""),
            "Skills": list_to_text(profile.get("skills", [])),
            "Interests": list_to_text(profile.get("interests", [])),
            "Bio": profile.get("bio", ""),
            "Company": profile.get("company", ""),
            "JobRole": profile.get("jobRole", ""),
            "Experience": profile.get("experience", ""),
            "Projects": projects_to_text(profile.get("projects", [])),
            "MentorshipAvailable": profile.get("mentorshipAvailable", True),
        })

    return pd.DataFrame(rows)


# =====================================================
# DATA PREPROCESSING
# =====================================================

def preprocess_data(data):
    data = data.fillna("")

    data["ProfileText"] = (
        data["Branch"].astype(str) + " " +
        data["Domain"].astype(str) + " " +
        data["Skills"].astype(str) + " " +
        data["Interests"].astype(str) + " " +
        data["Bio"].astype(str) + " " +
        data["Company"].astype(str) + " " +
        data["JobRole"].astype(str) + " " +
        data["Experience"].astype(str) + " " +
        data["Projects"].astype(str)
    )

    data["ProfileText"] = data["ProfileText"].str.lower()

    return data


# =====================================================
# K-MEANS CLUSTERING
# =====================================================

def choose_k(data):
    unique_domains = (
        data["Domain"]
        .astype(str)
        .str.lower()
        .replace("", pd.NA)
        .dropna()
        .nunique()
    )

    if unique_domains >= 2:
        return min(unique_domains, 5)

    return min(3, len(data))


def run_kmeans(data):
    if len(data) < 2:
        send_error("At least 2 profiles are required for clustering.")

    vectorizer = TfidfVectorizer(stop_words="english")
    X = vectorizer.fit_transform(data["ProfileText"])

    optimal_k = choose_k(data)

    if len(data) < optimal_k:
        optimal_k = len(data)

    if optimal_k < 2:
        optimal_k = 2

    kmeans = KMeans(
        n_clusters=optimal_k,
        random_state=42,
        n_init=10
    )

    data["Cluster"] = kmeans.fit_predict(X)

    return data, X, optimal_k


# =====================================================
# CLUSTER INTERPRETATION
# =====================================================

def count_keywords(text, keywords):
    score = 0

    for keyword in keywords:
        score += text.count(keyword)

    return score


def assign_cluster_names(data):
    domain_keywords = {
        "AI / ML / Data Science": [
            "data", "science", "python", "machine", "learning",
            "analytics", "sql", "visualization", "ai", "ml"
        ],
        "Web Development / Software Engineering": [
            "web", "react", "node", "javascript", "html", "css",
            "mongodb", "express", "frontend", "full stack", "software"
        ],
        "Cybersecurity / Networking": [
            "cybersecurity", "security", "linux", "network",
            "ethical", "hacking", "penetration", "testing"
        ],
        "IoT / Embedded Systems / Electronics": [
            "iot", "embedded", "vlsi", "electronics", "arduino",
            "microcontroller", "sensor"
        ],
        "Career Guidance / Placement / Higher Studies": [
            "placement", "career", "resume", "interview", "higher",
            "studies", "internship", "mentorship"
        ],
    }

    cluster_name_map = {}

    for cluster in sorted(data["Cluster"].unique()):
        cluster_data = data[data["Cluster"] == cluster]
        combined_text = " ".join(cluster_data["ProfileText"].tolist())

        scores = {}

        for domain_name, keywords in domain_keywords.items():
            scores[domain_name] = count_keywords(combined_text, keywords)

        best_domain = max(scores, key=scores.get)

        if scores[best_domain] == 0:
            best_domain = "General Alumni Mentorship"

        cluster_name_map[cluster] = best_domain

    data["ClusterName"] = data["Cluster"].map(cluster_name_map)

    data["ClusterDisplayName"] = (
        "Cluster " +
        data["Cluster"].astype(str) +
        " - " +
        data["ClusterName"]
    )

    return data


# =====================================================
# GRAPH HELPERS
# =====================================================

def fig_to_base64():
    buffer = BytesIO()

    plt.tight_layout()
    plt.savefig(
        buffer,
        format="png",
        dpi=140,
        bbox_inches="tight"
    )

    plt.close()

    buffer.seek(0)

    image_base64 = base64.b64encode(
        buffer.read()
    ).decode("utf-8")

    return f"data:image/png;base64,{image_base64}"


def generate_elbow_graph(X):
    if X.shape[0] < 3:
        return ""

    inertia_values = []

    max_k = min(8, X.shape[0] - 1)
    k_values = range(2, max_k + 1)

    for k in k_values:
        model = KMeans(
            n_clusters=k,
            random_state=42,
            n_init=10
        )

        model.fit(X)
        inertia_values.append(model.inertia_)

    plt.figure(figsize=(8, 5))
    plt.plot(list(k_values), inertia_values, marker="o")
    plt.xlabel("Number of Clusters (K)")
    plt.ylabel("Inertia / WCSS")
    plt.title("Elbow Method for Selecting K")
    plt.xticks(list(k_values))

    return fig_to_base64()


def generate_pca_graph(data, X, selected_name, recommended_names):
    if X.shape[0] < 2:
        return ""

    pca = PCA(n_components=2, random_state=42)
    X_pca = pca.fit_transform(X.toarray())

    data["PCA1"] = X_pca[:, 0]
    data["PCA2"] = X_pca[:, 1]

    plt.figure(figsize=(9, 5.8))

    for cluster in sorted(data["Cluster"].unique()):
        cluster_data = data[data["Cluster"] == cluster]

        plt.scatter(
            cluster_data["PCA1"],
            cluster_data["PCA2"],
            label=f"Cluster {cluster}"
        )

    names_to_label = [selected_name.lower()]

    for name in recommended_names:
        names_to_label.append(name.lower())

    for _, row in data.iterrows():
        if row["Name"].lower() in names_to_label:
            plt.text(
                row["PCA1"] + 0.01,
                row["PCA2"] + 0.01,
                row["Name"],
                fontsize=9
            )

    plt.xlabel("PCA Component 1")
    plt.ylabel("PCA Component 2")
    plt.title("PCA Visualization of User Clusters")
    plt.legend()

    return fig_to_base64()


def generate_cluster_distribution_graph(data):
    cluster_counts = (
        data["ClusterDisplayName"]
        .value_counts()
        .sort_index()
    )

    plt.figure(figsize=(9, 5))
    plt.bar(cluster_counts.index, cluster_counts.values)
    plt.xlabel("Cluster")
    plt.ylabel("Number of Profiles")
    plt.title("Distribution of Profiles Across Clusters")
    plt.xticks(rotation=25, ha="right")

    return fig_to_base64()


# =====================================================
# FINAL SEGMENTED USERS
# =====================================================

def create_final_segmented_users(data):
    segmented_users = []

    for _, row in data.iterrows():
        segmented_users.append({
            "name": row["Name"],
            "role": row["Role"],
            "domain": row["Domain"],
            "branch": row["Branch"],
            "cluster": int(row["Cluster"]),
            "clusterName": row["ClusterName"],
        })

    return segmented_users


# =====================================================
# CLUSTER SUMMARY
# =====================================================

def create_cluster_summary(data):
    summary = []

    for cluster in sorted(data["Cluster"].unique()):
        cluster_data = data[data["Cluster"] == cluster]

        summary.append({
            "cluster": int(cluster),
            "clusterName": cluster_data.iloc[0]["ClusterName"],
            "totalProfiles": int(len(cluster_data)),
            "students": int((cluster_data["Role"].str.lower() == "student").sum()),
            "alumni": int((cluster_data["Role"].str.lower() == "alumni").sum()),
            "domains": sorted(
                cluster_data["Domain"]
                .dropna()
                .astype(str)
                .unique()
                .tolist()
            ),
        })

    return summary


# =====================================================
# RECOMMENDATION REASON
# =====================================================

def clean_words(text):
    text = str(text).lower()
    text = re.sub(r"[^a-zA-Z0-9\s]", " ", text)

    stop_words = {
        "and", "or", "the", "is", "are", "for", "to", "with",
        "in", "on", "of", "a", "an", "as", "by", "at", "can",
        "i", "am", "have", "has", "work", "interested"
    }

    words = [
        word for word in text.split()
        if word not in stop_words and len(word) > 2
    ]

    return set(words)


def generate_reason(student_profile, alumni_profile):
    student_words = clean_words(student_profile)
    alumni_words = clean_words(alumni_profile)

    common_words = list(student_words.intersection(alumni_words))

    if not common_words:
        return "Recommended because this alumni profile belongs to the same user segment."

    top_words = common_words[:6]

    return (
        "Recommended because both profiles match in: "
        + ", ".join(top_words)
        + "."
    )


# =====================================================
# TOP ALUMNI RECOMMENDATION
# =====================================================

def recommend_top_alumni(data, X, student_name, optimal_k):
    student = data[
        (data["Name"].str.lower() == student_name.lower()) &
        (data["Role"].str.lower() == "student")
    ]

    if student.empty:
        available_students = (
            data[data["Role"].str.lower() == "student"]["Name"]
            .dropna()
            .tolist()
        )

        send_error(
            "Student not found. Available students: "
            + ", ".join(available_students)
        )

    student_index = student.index[0]
    student_cluster = student.iloc[0]["Cluster"]
    student_cluster_name = student.iloc[0]["ClusterName"]
    student_profile = student.iloc[0]["ProfileText"]

    same_cluster_alumni = data[
        (data["Role"].str.lower() == "alumni") &
        (data["Cluster"] == student_cluster) &
        (data["MentorshipAvailable"] == True)
    ]

    all_alumni = data[
        (data["Role"].str.lower() == "alumni") &
        (data["MentorshipAvailable"] == True)
    ]

    if all_alumni.empty:
        send_error("No alumni profiles available for recommendation.")

    if len(same_cluster_alumni) >= 3:
        alumni_candidates = same_cluster_alumni
    else:
        alumni_candidates = all_alumni

    recommendations = []

    for alumni_index, alumni_row in alumni_candidates.iterrows():
        similarity = cosine_similarity(
            X[student_index],
            X[alumni_index]
        )[0][0]

        match_percentage = round(similarity * 100, 2)

        reason = generate_reason(
            student_profile,
            alumni_row["ProfileText"]
        )

        recommendations.append({
            "name": alumni_row["Name"],
            "email": alumni_row["Email"],
            "domain": alumni_row["Domain"],
            "branch": alumni_row["Branch"],
            "company": alumni_row["Company"],
            "jobRole": alumni_row["JobRole"],
            "clusterName": alumni_row["ClusterName"],
            "matchPercentage": match_percentage,
            "reason": reason,
        })

    recommendations = sorted(
        recommendations,
        key=lambda item: item["matchPercentage"],
        reverse=True
    )[:3]

    recommended_names = [
        item["name"]
        for item in recommendations
    ]

    cluster_summary = create_cluster_summary(data)

    elbow_graph = generate_elbow_graph(X)

    pca_graph = generate_pca_graph(
        data,
        X,
        student.iloc[0]["Name"],
        recommended_names
    )

    distribution_graph = generate_cluster_distribution_graph(data)

    response = {
        "success": True,
        "studentName": student.iloc[0]["Name"],
        "studentEmail": student.iloc[0]["Email"],
        "studentDomain": student.iloc[0]["Domain"],
        "assignedCluster": student_cluster_name,
        "totalProfilesUsed": int(len(data)),
        "totalStudents": int((data["Role"].str.lower() == "student").sum()),
        "totalAlumni": int((data["Role"].str.lower() == "alumni").sum()),
        "optimalK": int(optimal_k),
        "finalSegmentedUsers": create_final_segmented_users(data),
        "clusterSummary": cluster_summary,
        "recommendations": recommendations,
        "graphs": {
            "elbowGraph": elbow_graph,
            "pcaGraph": pca_graph,
            "clusterDistributionGraph": distribution_graph
        }
    }

    send_json_response(response)


# =====================================================
# MAIN
# =====================================================

def main():
    if len(sys.argv) < 2:
        send_error(
            "Student name is required. Example: python mongodb_ml_api.py \"Rishitha Matam\""
        )

    student_name = sys.argv[1].strip()

    profiles = fetch_profiles_from_mongodb()

    data = convert_profiles_to_dataframe(profiles)

    data = preprocess_data(data)

    data, X, optimal_k = run_kmeans(data)

    data = assign_cluster_names(data)

    recommend_top_alumni(
        data,
        X,
        student_name,
        optimal_k
    )


if __name__ == "__main__":
    main()