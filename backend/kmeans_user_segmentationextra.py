import os
import re
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics.pairwise import cosine_similarity


# =====================================================
# FILE NAMES
# =====================================================

DATASET_FILE = "alumniconnect_ml_dataset.csv"
SEGMENTED_OUTPUT_FILE = "segmented_users_output.csv"


# =====================================================
# DEFAULT DATASET
# =====================================================

def create_default_dataset():
    users = [
        ["U001", "Akhila", "Student", "CSE", "Python Machine Learning Data Analysis", "Data Science", "Internship", "Beginner", "AI ML", "Hyderabad"],
        ["U002", "Rahul", "Alumni", "CSE", "Python Machine Learning Data Science", "Data Scientist", "Mentorship", "Expert", "AI ML", "Bangalore"],
        ["U003", "Teja", "Student", "IT", "Python AI Deep Learning", "AI ML", "Internship", "Intermediate", "AI ML", "Hyderabad"],
        ["U004", "Nisha", "Alumni", "CSE", "AI Machine Learning Python Deep Learning", "AI Engineer", "Mentorship", "Expert", "AI ML", "Chennai"],

        ["U005", "Ravi", "Student", "CSE", "React JavaScript HTML CSS", "Web Development", "Placement", "Beginner", "Frontend", "Hyderabad"],
        ["U006", "Priya", "Alumni", "IT", "React Node JavaScript MongoDB", "Software Developer", "Mentorship", "Expert", "Full Stack", "Bangalore"],
        ["U007", "Manoj", "Student", "CSE", "HTML CSS JavaScript React", "Frontend Development", "Placement", "Beginner", "Frontend", "Hyderabad"],
        ["U008", "Harsha", "Alumni", "IT", "Frontend React JavaScript UI Development", "Frontend Developer", "Mentorship", "Expert", "Frontend", "Pune"],

        ["U009", "Sneha", "Student", "IT", "Cybersecurity Networking Linux", "Cybersecurity", "Placement", "Beginner", "Security", "Hyderabad"],
        ["U010", "Arjun", "Alumni", "CSE", "Cybersecurity Ethical Hacking Linux", "Security Analyst", "Mentorship", "Expert", "Security", "Bangalore"],
        ["U011", "Bhavana", "Student", "CSE", "Network Security Cryptography Linux", "Information Security", "Internship", "Intermediate", "Security", "Chennai"],
        ["U012", "Naveen", "Alumni", "IT", "Network Security Penetration Testing Linux", "Cybersecurity Engineer", "Mentorship", "Expert", "Security", "Hyderabad"],

        ["U013", "Kiran", "Student", "ECE", "IoT Embedded Systems Python", "IoT", "Project Guidance", "Intermediate", "IoT", "Hyderabad"],
        ["U014", "Divya", "Alumni", "ECE", "IoT Arduino Embedded Systems", "IoT Engineer", "Mentorship", "Expert", "IoT", "Bangalore"],
        ["U015", "Anu", "Student", "ECE", "VLSI Embedded C Microcontrollers", "Embedded Systems", "Higher Studies", "Beginner", "Embedded", "Chennai"],
        ["U016", "Sridhar", "Alumni", "ECE", "Embedded C VLSI Microcontrollers", "Embedded Engineer", "Mentorship", "Expert", "Embedded", "Hyderabad"],

        ["U017", "Pranav", "Student", "CSE", "AWS Cloud Linux Docker", "Cloud Computing", "Internship", "Beginner", "Cloud", "Hyderabad"],
        ["U018", "Ishika", "Alumni", "IT", "AWS Cloud DevOps Docker Kubernetes", "Cloud Engineer", "Mentorship", "Expert", "Cloud", "Bangalore"],
        ["U019", "Ramesh", "Student", "IT", "Docker Kubernetes CI CD Jenkins", "DevOps", "Placement", "Intermediate", "DevOps", "Chennai"],
        ["U020", "Lavanya", "Alumni", "CSE", "DevOps Jenkins Docker Kubernetes AWS", "DevOps Engineer", "Mentorship", "Expert", "DevOps", "Hyderabad"],

        ["U021", "Sravya", "Student", "CSE", "Resume Interview Communication Aptitude", "Placement Preparation", "Placement", "Beginner", "Career Guidance", "Hyderabad"],
        ["U022", "Mahesh", "Alumni", "CSE", "Interview Preparation Resume Building Career Guidance", "Career Mentor", "Mentorship", "Expert", "Career Guidance", "Bangalore"],
        ["U023", "Ritika", "Student", "IT", "GRE IELTS SOP LOR", "Higher Studies", "Higher Studies", "Beginner", "Higher Studies", "Chennai"],
        ["U024", "Sameer", "Alumni", "IT", "MS Abroad GRE IELTS SOP LOR", "Graduate Student Mentor", "Mentorship", "Expert", "Higher Studies", "Hyderabad"],
    ]

    columns = [
        "UserID",
        "Name",
        "Role",
        "Department",
        "Skills",
        "CareerInterest",
        "Goal",
        "ExperienceLevel",
        "MentorshipArea",
        "Location",
    ]

    data = pd.DataFrame(users, columns=columns)
    data.to_csv(DATASET_FILE, index=False)
    return data


# =====================================================
# LOAD DATASET
# =====================================================

def load_dataset():
    if os.path.exists(DATASET_FILE):
        print(f"Existing dataset found: {DATASET_FILE}")
        data = pd.read_csv(DATASET_FILE)
    else:
        print("No dataset found. Creating default dataset...")
        data = create_default_dataset()

    return data


# =====================================================
# ADD NEW USER
# =====================================================

def add_new_user(data):
    print("\nDo you want to add a new user profile?")
    choice = input("Enter yes or no: ").strip().lower()

    if choice != "yes":
        return data, None

    print("\n===== Enter New User Details =====")

    name = input("Name: ").strip()
    role = input("Role Student/Alumni: ").strip().capitalize()
    department = input("Department Example CSE/IT/ECE: ").strip()
    skills = input("Skills Example Python Machine Learning SQL: ").strip()
    career_interest = input("Career Interest Example Data Science/Web Development: ").strip()
    goal = input("Goal Example Internship/Placement/Mentorship/Higher Studies: ").strip()
    experience_level = input("Experience Level Beginner/Intermediate/Expert: ").strip()
    mentorship_area = input("Mentorship Area Example AI ML/Frontend/Security: ").strip()
    location = input("Location: ").strip()

    if role not in ["Student", "Alumni"]:
        print("Invalid role entered. Setting role as Student by default.")
        role = "Student"

    new_id = f"U{len(data) + 1:03d}"

    new_user = {
        "UserID": new_id,
        "Name": name,
        "Role": role,
        "Department": department,
        "Skills": skills,
        "CareerInterest": career_interest,
        "Goal": goal,
        "ExperienceLevel": experience_level,
        "MentorshipArea": mentorship_area,
        "Location": location,
    }

    data = pd.concat(
        [data, pd.DataFrame([new_user])],
        ignore_index=True
    )

    data.to_csv(DATASET_FILE, index=False)

    print("\nNew user added successfully.")
    print(f"New user saved with UserID: {new_id}")

    return data, name


# =====================================================
# DATA PREPROCESSING
# =====================================================

def preprocess_data(data):
    data = data.fillna("")

    data["ProfileText"] = (
        data["Department"].astype(str) + " " +
        data["Skills"].astype(str) + " " +
        data["CareerInterest"].astype(str) + " " +
        data["Goal"].astype(str) + " " +
        data["ExperienceLevel"].astype(str) + " " +
        data["MentorshipArea"].astype(str) + " " +
        data["Location"].astype(str)
    )

    data["ProfileText"] = data["ProfileText"].str.lower()

    return data


# =====================================================
# ELBOW METHOD
# =====================================================

def generate_elbow_graph(X):
    inertia_values = []

    max_k = min(10, X.shape[0] - 1)
    k_values = range(2, max_k + 1)

    for k in k_values:
        model = KMeans(n_clusters=k, random_state=42, n_init=10)
        model.fit(X)
        inertia_values.append(model.inertia_)

    plt.figure(figsize=(8, 5))
    plt.plot(list(k_values), inertia_values, marker="o")
    plt.xlabel("Number of Clusters (K)")
    plt.ylabel("Inertia / WCSS")
    plt.title("Elbow Method for Selecting Optimal K")
    plt.xticks(list(k_values))
    plt.tight_layout()
    plt.savefig("elbow_method.png")
    plt.close()

    print("Elbow graph saved as: elbow_method.png")


# =====================================================
# K-MEANS CLUSTERING
# =====================================================

def run_kmeans(data):
    vectorizer = TfidfVectorizer(stop_words="english")
    X = vectorizer.fit_transform(data["ProfileText"])

    generate_elbow_graph(X)

    optimal_k = 5

    if len(data) < optimal_k:
        optimal_k = len(data)

    kmeans = KMeans(
        n_clusters=optimal_k,
        random_state=42,
        n_init=10
    )

    data["Cluster"] = kmeans.fit_predict(X)

    return data, X, vectorizer, optimal_k


# =====================================================
# IMPROVED CLUSTER INTERPRETATION
# =====================================================

def count_keywords(text, keywords):
    score = 0
    for keyword in keywords:
        score += text.count(keyword)
    return score


def assign_cluster_names(data):
    domain_keywords = {
        "AI / ML / Data Science": [
            "machine", "learning", "ai", "data", "science",
            "analytics", "deep", "python", "pandas", "numpy",
            "statistics", "nlp", "modeling"
        ],
        "Web Development / Software Engineering": [
            "react", "frontend", "backend", "javascript", "web",
            "full stack", "node", "html", "css", "mongodb",
            "express", "spring", "java", "typescript"
        ],
        "Cybersecurity / Networking": [
            "security", "cyber", "network", "linux", "hacking",
            "cryptography", "forensics", "penetration", "vulnerability",
            "iam", "risk"
        ],
        "IoT / Embedded Systems / Electronics": [
            "iot", "embedded", "vlsi", "electronics", "arduino",
            "microcontrollers", "sensors", "robotics", "verilog",
            "raspberry", "automation"
        ],
        "Cloud / DevOps": [
            "cloud", "aws", "azure", "docker", "devops",
            "kubernetes", "jenkins", "ci", "cd", "automation",
            "infrastructure"
        ],
        "Career Guidance / Placement / Higher Studies": [
            "resume", "interview", "placement", "gre", "ielts",
            "higher", "studies", "sop", "lor", "career",
            "aptitude", "communication", "job", "scholarship"
        ],
    }

    cluster_name_map = {}

    for cluster in sorted(data["Cluster"].unique()):
        cluster_data = data[data["Cluster"] == cluster]

        combined_text = " ".join(
            (
                cluster_data["Skills"].astype(str) + " " +
                cluster_data["CareerInterest"].astype(str) + " " +
                cluster_data["Goal"].astype(str) + " " +
                cluster_data["MentorshipArea"].astype(str)
            ).str.lower().tolist()
        )

        scores = {}

        for domain_name, keywords in domain_keywords.items():
            scores[domain_name] = count_keywords(combined_text, keywords)

        best_domain = max(scores, key=scores.get)

        if scores[best_domain] == 0:
            best_domain = "General Career Mentorship"

        cluster_name_map[cluster] = best_domain

        print(f"\nCluster {cluster} keyword scores:")
        for domain, score in scores.items():
            print(f"{domain}: {score}")
        print(f"Assigned name: {best_domain}")

    data["ClusterName"] = data["Cluster"].map(cluster_name_map)

    # This keeps chart labels unique even if two clusters get the same theme
    data["ClusterDisplayName"] = (
        "Cluster " +
        data["Cluster"].astype(str) +
        " - " +
        data["ClusterName"]
    )

    return data


# =====================================================
# PCA VISUALIZATION - CLEAN LABELS ONLY
# =====================================================

def generate_pca_visualization(data, X, highlight_name=None, recommended_names=None):
    if recommended_names is None:
        recommended_names = []

    pca = PCA(n_components=2, random_state=42)
    X_pca = pca.fit_transform(X.toarray())

    data["PCA1"] = X_pca[:, 0]
    data["PCA2"] = X_pca[:, 1]

    plt.figure(figsize=(11, 7))

    for cluster in sorted(data["Cluster"].unique()):
        cluster_data = data[data["Cluster"] == cluster]

        plt.scatter(
            cluster_data["PCA1"],
            cluster_data["PCA2"],
            label=f"Cluster {cluster}"
        )

    # Label only new/selected student and top recommended alumni
    names_to_label = []

    if highlight_name:
        names_to_label.append(highlight_name.lower())

    for name in recommended_names:
        names_to_label.append(name.lower())

    for _, row in data.iterrows():
        if row["Name"].lower() in names_to_label:
            plt.text(
                row["PCA1"] + 0.01,
                row["PCA2"] + 0.01,
                row["Name"],
                fontsize=10
            )

    plt.xlabel("PCA Component 1")
    plt.ylabel("PCA Component 2")
    plt.title("PCA Visualization of AlumniConnect User Clusters")
    plt.legend()
    plt.tight_layout()
    plt.savefig("cluster_visualization.png")
    plt.close()

    print("Clean PCA cluster visualization saved as: cluster_visualization.png")


# =====================================================
# CLUSTER DISTRIBUTION GRAPH - FIXED
# =====================================================

def generate_cluster_distribution(data):
    cluster_counts = (
        data["ClusterDisplayName"]
        .value_counts()
        .sort_index()
    )

    plt.figure(figsize=(12, 6))
    plt.bar(cluster_counts.index, cluster_counts.values)
    plt.xlabel("Cluster")
    plt.ylabel("Number of Users")
    plt.title("Distribution of Users Across K-Means Clusters")
    plt.xticks(rotation=30, ha="right")
    plt.tight_layout()
    plt.savefig("cluster_distribution.png")
    plt.close()

    print("Fixed cluster distribution saved as: cluster_distribution.png")


# =====================================================
# RECOMMENDATION REASON
# =====================================================

def clean_words(text):
    text = str(text).lower()
    text = re.sub(r"[^a-zA-Z0-9\s]", " ", text)

    stop_words = {
        "and", "or", "the", "is", "are", "for", "to", "with",
        "in", "on", "of", "a", "an", "as", "by", "at"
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

    top_words = common_words[:5]

    return (
        "Recommended because both profiles match in: "
        + ", ".join(top_words)
        + "."
    )


# =====================================================
# TOP 3 ALUMNI RECOMMENDATION
# =====================================================

def recommend_top_alumni(data, X, student_name):
    student = data[
        (data["Name"].str.lower() == student_name.lower()) &
        (data["Role"].str.lower() == "student")
    ]

    if student.empty:
        print("\nNo student found for recommendation.")
        return []

    student_index = student.index[0]
    student_cluster = student.iloc[0]["Cluster"]
    student_cluster_name = student.iloc[0]["ClusterName"]
    student_profile = student.iloc[0]["ProfileText"]

    alumni_same_cluster = data[
        (data["Role"].str.lower() == "alumni") &
        (data["Cluster"] == student_cluster)
    ]

    if alumni_same_cluster.empty:
        print("\nNo alumni found in the same cluster.")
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
            "Department": alumni_row["Department"],
            "CareerInterest": alumni_row["CareerInterest"],
            "MentorshipArea": alumni_row["MentorshipArea"],
            "Location": alumni_row["Location"],
            "ClusterName": alumni_row["ClusterName"],
            "MatchPercentage": match_percentage,
            "Reason": reason,
        })

    recommendations_df = pd.DataFrame(recommendations)

    recommendations_df = recommendations_df.sort_values(
        by="MatchPercentage",
        ascending=False
    ).head(3)

    print("\n===== Top 3 Alumni Mentor Recommendations =====")
    print(f"\nStudent Name: {student_name}")
    print(f"Assigned Cluster: {student_cluster_name}")

    print("\nRecommended Alumni:\n")

    for _, row in recommendations_df.iterrows():
        print(f"{row['Name']} - {row['MatchPercentage']}% match")
        print(f"Domain: {row['CareerInterest']}")
        print(f"Mentorship Area: {row['MentorshipArea']}")
        print(f"Location: {row['Location']}")
        print(f"Reason: {row['Reason']}")
        print("-" * 50)

    csv_file = f"recommendations_for_{student_name}.csv"
    recommendations_df.to_csv(csv_file, index=False)

    report_file = f"recommendation_report_{student_name}.txt"

    with open(report_file, "w", encoding="utf-8") as file:
        file.write("AlumniConnect ML Recommendation Report\n")
        file.write("=" * 45 + "\n\n")
        file.write(f"Student Name: {student_name}\n")
        file.write(f"Assigned Cluster: {student_cluster_name}\n\n")
        file.write("Top 3 Recommended Alumni:\n\n")

        for _, row in recommendations_df.iterrows():
            file.write(f"Name: {row['Name']}\n")
            file.write(f"Match Percentage: {row['MatchPercentage']}%\n")
            file.write(f"Domain: {row['CareerInterest']}\n")
            file.write(f"Mentorship Area: {row['MentorshipArea']}\n")
            file.write(f"Location: {row['Location']}\n")
            file.write(f"Reason: {row['Reason']}\n")
            file.write("-" * 45 + "\n")

    print(f"\nRecommendation CSV saved as: {csv_file}")
    print(f"Recommendation report saved as: {report_file}")

    return recommendations_df["Name"].tolist()


# =====================================================
# MAIN PROGRAM
# =====================================================

def main():
    data = load_dataset()

    data, new_user_name = add_new_user(data)

    data = preprocess_data(data)

    data, X, vectorizer, optimal_k = run_kmeans(data)

    data = assign_cluster_names(data)

    data.to_csv(SEGMENTED_OUTPUT_FILE, index=False)

    print("\n===== Final Segmented Users =====\n")
    print(
        data[
            [
                "UserID",
                "Name",
                "Role",
                "Department",
                "CareerInterest",
                "Goal",
                "Cluster",
                "ClusterName",
            ]
        ]
    )

    print(f"\nSegmented output saved as: {SEGMENTED_OUTPUT_FILE}")

    if new_user_name:
        selected_name = new_user_name
    else:
        selected_name = input("\nEnter a student name to get recommendations: ").strip()

    recommended_names = recommend_top_alumni(data, X, selected_name)

    generate_pca_visualization(
        data,
        X,
        highlight_name=selected_name,
        recommended_names=recommended_names
    )

    generate_cluster_distribution(data)


if __name__ == "__main__":
    main()