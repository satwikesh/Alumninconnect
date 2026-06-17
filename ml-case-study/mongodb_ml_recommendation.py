import os
import re
import pandas as pd
import matplotlib.pyplot as plt

from pymongo import MongoClient
from dotenv import load_dotenv

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics.pairwise import cosine_similarity


# =====================================================
# LOAD ENV FILE
# =====================================================

# This loads backend/.env because your MongoDB URI is stored there
BACKEND_ENV_PATH = os.path.join("..", "backend", ".env")
load_dotenv(BACKEND_ENV_PATH)

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = "alumniconnect"


# =====================================================
# FILE OUTPUTS
# =====================================================

SEGMENTED_OUTPUT_FILE = "mongodb_segmented_users_output.csv"
CLUSTER_VISUALIZATION_FILE = "mongodb_cluster_visualization.png"
CLUSTER_DISTRIBUTION_FILE = "mongodb_cluster_distribution.png"
ELBOW_GRAPH_FILE = "mongodb_elbow_method.png"


# =====================================================
# CONNECT TO MONGODB
# =====================================================

def fetch_profiles_from_mongodb():
    if not MONGO_URI:
        raise ValueError("MONGO_URI not found. Check backend/.env file.")

    client = MongoClient(MONGO_URI)
    db = client[DATABASE_NAME]
    profiles_collection = db["profiles"]

    profiles = list(profiles_collection.find({}))

    if not profiles:
        raise ValueError("No profiles found in MongoDB profiles collection.")

    print(f"Fetched {len(profiles)} profiles from MongoDB.")

    return profiles


# =====================================================
# CONVERT MONGODB DATA TO DATAFRAME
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

    data = pd.DataFrame(rows)

    return data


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
# ELBOW METHOD
# =====================================================

def generate_elbow_graph(X):
    if X.shape[0] < 3:
        print("Not enough profiles for elbow graph.")
        return

    inertia_values = []
    max_k = min(8, X.shape[0] - 1)
    k_values = range(2, max_k + 1)

    for k in k_values:
        model = KMeans(n_clusters=k, random_state=42, n_init=10)
        model.fit(X)
        inertia_values.append(model.inertia_)

    plt.figure(figsize=(8, 5))
    plt.plot(list(k_values), inertia_values, marker="o")
    plt.xlabel("Number of Clusters (K)")
    plt.ylabel("Inertia / WCSS")
    plt.title("Elbow Method for MongoDB Profile Clustering")
    plt.xticks(list(k_values))
    plt.tight_layout()
    plt.savefig(ELBOW_GRAPH_FILE)
    plt.close()

    print(f"Elbow graph saved as: {ELBOW_GRAPH_FILE}")


# =====================================================
# K-MEANS CLUSTERING
# =====================================================

def choose_k(data):
    unique_domains = data["Domain"].str.lower().replace("", pd.NA).dropna().nunique()

    if unique_domains >= 2:
        return min(unique_domains, 5)

    return min(3, len(data))


def run_kmeans(data):
    vectorizer = TfidfVectorizer(stop_words="english")
    X = vectorizer.fit_transform(data["ProfileText"])

    generate_elbow_graph(X)

    optimal_k = choose_k(data)

    if len(data) < optimal_k:
        optimal_k = len(data)

    if optimal_k < 2:
        raise ValueError("Need at least 2 profiles for clustering.")

    kmeans = KMeans(
        n_clusters=optimal_k,
        random_state=42,
        n_init=10
    )

    data["Cluster"] = kmeans.fit_predict(X)

    print(f"K-Means completed with K = {optimal_k}")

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

        print(f"\nCluster {cluster} assigned name: {best_domain}")

    data["ClusterName"] = data["Cluster"].map(cluster_name_map)

    data["ClusterDisplayName"] = (
        "Cluster " +
        data["Cluster"].astype(str) +
        " - " +
        data["ClusterName"]
    )

    return data


# =====================================================
# RECOMMENDATION REASON
# =====================================================

def clean_words(text):
    text = str(text).lower()
    text = re.sub(r"[^a-zA-Z0-9\s]", " ", text)

    stop_words = {
        "and", "or", "the", "is", "are", "for", "to", "with",
        "in", "on", "of", "a", "an", "as", "by", "at", "can",
        "i", "am", "have", "has"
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
        return "Recommended because the alumni belongs to the same user segment."

    top_words = common_words[:6]

    return (
        "Recommended because both profiles match in: "
        + ", ".join(top_words)
        + "."
    )


# =====================================================
# TOP ALUMNI RECOMMENDATION
# =====================================================

def recommend_top_alumni(data, X, student_name):
    student = data[
        (data["Name"].str.lower() == student_name.lower()) &
        (data["Role"].str.lower() == "student")
    ]

    if student.empty:
        print("\nNo student found with that name.")
        print("\nAvailable students:")

        students = data[data["Role"].str.lower() == "student"]

        for name in students["Name"].tolist():
            print(f"- {name}")

        return []

    student_index = student.index[0]
    student_cluster = student.iloc[0]["Cluster"]
    student_cluster_name = student.iloc[0]["ClusterName"]
    student_profile = student.iloc[0]["ProfileText"]

    alumni_same_cluster = data[
        (data["Role"].str.lower() == "alumni") &
        (data["Cluster"] == student_cluster) &
        (data["MentorshipAvailable"] == True)
    ]

    # Fallback: if no alumni in same cluster, compare with all alumni
    if alumni_same_cluster.empty:
        print("\nNo alumni found in the same cluster. Comparing with all alumni instead.")

        alumni_same_cluster = data[
            (data["Role"].str.lower() == "alumni") &
            (data["MentorshipAvailable"] == True)
        ]

    if alumni_same_cluster.empty:
        print("\nNo alumni profiles available for recommendation.")
        return []

    recommendations = []

    for alumni_index, alumni_row in alumni_same_cluster.iterrows():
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
            "Name": alumni_row["Name"],
            "Email": alumni_row["Email"],
            "Domain": alumni_row["Domain"],
            "Branch": alumni_row["Branch"],
            "Company": alumni_row["Company"],
            "JobRole": alumni_row["JobRole"],
            "ClusterName": alumni_row["ClusterName"],
            "MatchPercentage": match_percentage,
            "Reason": reason,
        })

    recommendations_df = pd.DataFrame(recommendations)

    recommendations_df = recommendations_df.sort_values(
        by="MatchPercentage",
        ascending=False
    ).head(3)

    print("\n===== Top Alumni Mentor Recommendations from MongoDB =====")
    print(f"\nStudent Name: {student_name}")
    print(f"Assigned Cluster: {student_cluster_name}")

    print("\nRecommended Alumni:\n")

    for _, row in recommendations_df.iterrows():
        print(f"{row['Name']} - {row['MatchPercentage']}% match")
        print(f"Domain: {row['Domain']}")
        print(f"Company: {row['Company']}")
        print(f"Job Role: {row['JobRole']}")
        print(f"Reason: {row['Reason']}")
        print("-" * 50)

    csv_file = f"mongodb_recommendations_for_{student_name}.csv"
    recommendations_df.to_csv(csv_file, index=False)

    report_file = f"mongodb_recommendation_report_{student_name}.txt"

    with open(report_file, "w", encoding="utf-8") as file:
        file.write("AlumniConnect MongoDB ML Recommendation Report\n")
        file.write("=" * 55 + "\n\n")
        file.write(f"Student Name: {student_name}\n")
        file.write(f"Assigned Cluster: {student_cluster_name}\n\n")
        file.write("Top Recommended Alumni:\n\n")

        for _, row in recommendations_df.iterrows():
            file.write(f"Name: {row['Name']}\n")
            file.write(f"Email: {row['Email']}\n")
            file.write(f"Match Percentage: {row['MatchPercentage']}%\n")
            file.write(f"Domain: {row['Domain']}\n")
            file.write(f"Company: {row['Company']}\n")
            file.write(f"Job Role: {row['JobRole']}\n")
            file.write(f"Reason: {row['Reason']}\n")
            file.write("-" * 45 + "\n")

    print(f"\nRecommendation CSV saved as: {csv_file}")
    print(f"Recommendation report saved as: {report_file}")

    return recommendations_df["Name"].tolist()


# =====================================================
# VISUALIZATION
# =====================================================

def generate_pca_visualization(data, X, selected_name=None, recommended_names=None):
    if recommended_names is None:
        recommended_names = []

    if X.shape[0] < 2:
        print("Not enough profiles for PCA visualization.")
        return

    pca = PCA(n_components=2, random_state=42)
    X_pca = pca.fit_transform(X.toarray())

    data["PCA1"] = X_pca[:, 0]
    data["PCA2"] = X_pca[:, 1]

    plt.figure(figsize=(10, 6))

    for cluster in sorted(data["Cluster"].unique()):
        cluster_data = data[data["Cluster"] == cluster]

        plt.scatter(
            cluster_data["PCA1"],
            cluster_data["PCA2"],
            label=f"Cluster {cluster}"
        )

    label_names = []

    if selected_name:
        label_names.append(selected_name.lower())

    for name in recommended_names:
        label_names.append(name.lower())

    for _, row in data.iterrows():
        if row["Name"].lower() in label_names:
            plt.text(
                row["PCA1"] + 0.01,
                row["PCA2"] + 0.01,
                row["Name"],
                fontsize=10
            )

    plt.xlabel("PCA Component 1")
    plt.ylabel("PCA Component 2")
    plt.title("MongoDB Profile Clusters using K-Means and PCA")
    plt.legend()
    plt.tight_layout()
    plt.savefig(CLUSTER_VISUALIZATION_FILE)
    plt.close()

    print(f"PCA visualization saved as: {CLUSTER_VISUALIZATION_FILE}")


def generate_cluster_distribution(data):
    cluster_counts = (
        data["ClusterDisplayName"]
        .value_counts()
        .sort_index()
    )

    plt.figure(figsize=(10, 5))
    plt.bar(cluster_counts.index, cluster_counts.values)
    plt.xlabel("Cluster")
    plt.ylabel("Number of Profiles")
    plt.title("Distribution of MongoDB Profiles Across Clusters")
    plt.xticks(rotation=30, ha="right")
    plt.tight_layout()
    plt.savefig(CLUSTER_DISTRIBUTION_FILE)
    plt.close()

    print(f"Cluster distribution saved as: {CLUSTER_DISTRIBUTION_FILE}")


# =====================================================
# MAIN PROGRAM
# =====================================================

def main():
    profiles = fetch_profiles_from_mongodb()

    data = convert_profiles_to_dataframe(profiles)

    print("\n===== Profiles Loaded from MongoDB =====")
    print(data[["Name", "Role", "Domain", "Branch", "Company", "JobRole"]])

    data = preprocess_data(data)

    data, X, optimal_k = run_kmeans(data)

    data = assign_cluster_names(data)

    data.to_csv(SEGMENTED_OUTPUT_FILE, index=False)

    print(f"\nSegmented MongoDB output saved as: {SEGMENTED_OUTPUT_FILE}")

    print("\nAvailable students:")
    students = data[data["Role"].str.lower() == "student"]

    for name in students["Name"].tolist():
        print(f"- {name}")

    selected_name = input("\nEnter student name for recommendation: ").strip()

    recommended_names = recommend_top_alumni(data, X, selected_name)

    generate_pca_visualization(
        data,
        X,
        selected_name=selected_name,
        recommended_names=recommended_names
    )

    generate_cluster_distribution(data)


if __name__ == "__main__":
    main()