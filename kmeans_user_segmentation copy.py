import pandas as pd
import matplotlib.pyplot as plt

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA


# =====================================================
# STEP 1: CREATE / LOAD DATASET
# =====================================================

users = [
    # AI / ML / Data Science
    ["U001", "Akhila", "Student", "CSE", "Python Machine Learning Data Analysis", "Data Science", "Internship", "Beginner", "AI ML", "Hyderabad"],
    ["U002", "Rahul", "Alumni", "CSE", "Python Machine Learning Data Science", "Data Scientist", "Mentorship", "Expert", "AI ML", "Bangalore"],
    ["U003", "Teja", "Student", "IT", "Python AI Deep Learning", "AI ML", "Internship", "Intermediate", "AI ML", "Hyderabad"],
    ["U004", "Nisha", "Alumni", "CSE", "AI Machine Learning Python Deep Learning", "AI Engineer", "Mentorship", "Expert", "AI ML", "Chennai"],
    ["U005", "Sanjana", "Student", "CSE", "Python Pandas NumPy Data Visualization", "Data Analytics", "Placement", "Beginner", "Data Science", "Hyderabad"],
    ["U006", "Vikram", "Alumni", "IT", "SQL Python PowerBI Data Analytics", "Data Analyst", "Mentorship", "Expert", "Data Science", "Pune"],
    ["U007", "Mounika", "Student", "CSE", "Machine Learning Python Statistics", "Machine Learning", "Project Guidance", "Intermediate", "AI ML", "Vijayawada"],
    ["U008", "Anil", "Alumni", "CSE", "ML Python Scikit Learn Data Modeling", "ML Engineer", "Mentorship", "Expert", "AI ML", "Hyderabad"],
    ["U009", "Harini", "Student", "IT", "Artificial Intelligence NLP Python", "NLP", "Higher Studies", "Intermediate", "AI ML", "Bangalore"],
    ["U010", "Karthik", "Alumni", "CSE", "Natural Language Processing Python Transformers", "NLP Engineer", "Mentorship", "Expert", "AI ML", "Chennai"],

    # Web Development / Software Engineering
    ["U011", "Ravi", "Student", "CSE", "React JavaScript HTML CSS", "Web Development", "Placement", "Beginner", "Frontend", "Hyderabad"],
    ["U012", "Priya", "Alumni", "IT", "React Node JavaScript MongoDB", "Software Developer", "Mentorship", "Expert", "Full Stack", "Bangalore"],
    ["U013", "Manoj", "Student", "CSE", "HTML CSS JavaScript React", "Frontend Development", "Placement", "Beginner", "Frontend", "Hyderabad"],
    ["U014", "Harsha", "Alumni", "IT", "Frontend React JavaScript UI Development", "Frontend Developer", "Mentorship", "Expert", "Frontend", "Pune"],
    ["U015", "Meena", "Student", "CSE", "Java Spring Boot SQL", "Backend Development", "Placement", "Intermediate", "Backend", "Chennai"],
    ["U016", "Varun", "Alumni", "CSE", "Java Spring Boot Backend SQL", "Backend Developer", "Mentorship", "Expert", "Backend", "Hyderabad"],
    ["U017", "Pooja", "Student", "IT", "MERN Stack React Express MongoDB", "Full Stack Development", "Internship", "Intermediate", "Full Stack", "Bangalore"],
    ["U018", "Rohit", "Alumni", "CSE", "MERN Stack React Node MongoDB Express", "Full Stack Developer", "Mentorship", "Expert", "Full Stack", "Hyderabad"],
    ["U019", "Deepika", "Student", "CSE", "JavaScript TypeScript React UI", "Frontend Development", "Project Guidance", "Beginner", "Frontend", "Chennai"],
    ["U020", "Suresh", "Alumni", "IT", "TypeScript React NextJS Frontend", "Frontend Engineer", "Mentorship", "Expert", "Frontend", "Pune"],

    # Cybersecurity
    ["U021", "Sneha", "Student", "IT", "Cybersecurity Networking Linux", "Cybersecurity", "Placement", "Beginner", "Security", "Hyderabad"],
    ["U022", "Arjun", "Alumni", "CSE", "Cybersecurity Ethical Hacking Linux", "Security Analyst", "Mentorship", "Expert", "Security", "Bangalore"],
    ["U023", "Bhavana", "Student", "CSE", "Network Security Cryptography Linux", "Information Security", "Internship", "Intermediate", "Security", "Chennai"],
    ["U024", "Naveen", "Alumni", "IT", "Network Security Penetration Testing Linux", "Cybersecurity Engineer", "Mentorship", "Expert", "Security", "Hyderabad"],
    ["U025", "Keerthi", "Student", "CSE", "Ethical Hacking Kali Linux Security", "Ethical Hacking", "Project Guidance", "Beginner", "Security", "Pune"],
    ["U026", "Ajay", "Alumni", "CSE", "Kali Linux Web Security Vulnerability Assessment", "Penetration Tester", "Mentorship", "Expert", "Security", "Bangalore"],
    ["U027", "Shreya", "Student", "IT", "Cloud Security IAM Networking", "Cloud Security", "Higher Studies", "Intermediate", "Security", "Hyderabad"],
    ["U028", "Tarun", "Alumni", "IT", "AWS Security Cloud IAM Risk Management", "Cloud Security Engineer", "Mentorship", "Expert", "Security", "Chennai"],
    ["U029", "Lasya", "Student", "CSE", "Cyber Law Digital Forensics Security", "Digital Forensics", "Placement", "Beginner", "Security", "Vijayawada"],
    ["U030", "Dinesh", "Alumni", "CSE", "Digital Forensics Incident Response Security", "Forensics Analyst", "Mentorship", "Expert", "Security", "Pune"],

    # IoT / Embedded / Electronics
    ["U031", "Kiran", "Student", "ECE", "IoT Embedded Systems Python", "IoT", "Project Guidance", "Intermediate", "IoT", "Hyderabad"],
    ["U032", "Divya", "Alumni", "ECE", "IoT Arduino Embedded Systems", "IoT Engineer", "Mentorship", "Expert", "IoT", "Bangalore"],
    ["U033", "Anu", "Student", "ECE", "VLSI Embedded C Microcontrollers", "Embedded Systems", "Higher Studies", "Beginner", "Embedded", "Chennai"],
    ["U034", "Sridhar", "Alumni", "ECE", "Embedded C VLSI Microcontrollers", "Embedded Engineer", "Mentorship", "Expert", "Embedded", "Hyderabad"],
    ["U035", "Charan", "Student", "ECE", "Arduino Sensors IoT Robotics", "Robotics", "Internship", "Beginner", "IoT", "Pune"],
    ["U036", "Rekha", "Alumni", "ECE", "Robotics IoT Sensors Automation", "Robotics Engineer", "Mentorship", "Expert", "IoT", "Bangalore"],
    ["U037", "Neeraj", "Student", "ECE", "Raspberry Pi Embedded Linux IoT", "Embedded Linux", "Project Guidance", "Intermediate", "Embedded", "Hyderabad"],
    ["U038", "Swathi", "Alumni", "ECE", "Embedded Linux Raspberry Pi IoT", "Embedded Linux Engineer", "Mentorship", "Expert", "Embedded", "Chennai"],
    ["U039", "Madhav", "Student", "ECE", "VLSI Digital Electronics Verilog", "VLSI", "Higher Studies", "Intermediate", "VLSI", "Vijayawada"],
    ["U040", "Gayathri", "Alumni", "ECE", "VLSI Verilog ASIC Design", "VLSI Engineer", "Mentorship", "Expert", "VLSI", "Hyderabad"],

    # Cloud / DevOps
    ["U041", "Pranav", "Student", "CSE", "AWS Cloud Linux Docker", "Cloud Computing", "Internship", "Beginner", "Cloud", "Hyderabad"],
    ["U042", "Ishika", "Alumni", "IT", "AWS Cloud DevOps Docker Kubernetes", "Cloud Engineer", "Mentorship", "Expert", "Cloud", "Bangalore"],
    ["U043", "Ramesh", "Student", "IT", "Docker Kubernetes CI CD Jenkins", "DevOps", "Placement", "Intermediate", "DevOps", "Chennai"],
    ["U044", "Lavanya", "Alumni", "CSE", "DevOps Jenkins Docker Kubernetes AWS", "DevOps Engineer", "Mentorship", "Expert", "DevOps", "Hyderabad"],
    ["U045", "Yamini", "Student", "CSE", "Azure Cloud Networking Linux", "Cloud Computing", "Higher Studies", "Beginner", "Cloud", "Pune"],
    ["U046", "Gautham", "Alumni", "IT", "Azure Cloud Infrastructure Networking", "Cloud Consultant", "Mentorship", "Expert", "Cloud", "Bangalore"],
    ["U047", "Sowmya", "Student", "IT", "Linux Shell Scripting DevOps", "DevOps", "Project Guidance", "Intermediate", "DevOps", "Hyderabad"],
    ["U048", "Abhinav", "Alumni", "CSE", "Linux Automation Shell Scripting DevOps", "Automation Engineer", "Mentorship", "Expert", "DevOps", "Chennai"],
    ["U049", "Nandini", "Student", "CSE", "Cloud Security AWS IAM", "Cloud Security", "Internship", "Intermediate", "Cloud", "Vijayawada"],
    ["U050", "Lokesh", "Alumni", "IT", "AWS IAM Cloud Security Compliance", "Cloud Security Engineer", "Mentorship", "Expert", "Cloud", "Pune"],

    # Career / Placement / Higher Studies
    ["U051", "Sravya", "Student", "CSE", "Resume Interview Communication Aptitude", "Placement Preparation", "Placement", "Beginner", "Career Guidance", "Hyderabad"],
    ["U052", "Mahesh", "Alumni", "CSE", "Interview Preparation Resume Building Career Guidance", "Career Mentor", "Mentorship", "Expert", "Career Guidance", "Bangalore"],
    ["U053", "Ritika", "Student", "IT", "GRE IELTS SOP LOR", "Higher Studies", "Higher Studies", "Beginner", "Higher Studies", "Chennai"],
    ["U054", "Sameer", "Alumni", "IT", "MS Abroad GRE IELTS SOP LOR", "Graduate Student Mentor", "Mentorship", "Expert", "Higher Studies", "Hyderabad"],
    ["U055", "Tanvi", "Student", "CSE", "Soft Skills Group Discussion Interview", "Placement", "Placement", "Beginner", "Career Guidance", "Pune"],
    ["U056", "Nikhil", "Alumni", "CSE", "HR Interview Communication Placement Training", "Placement Mentor", "Mentorship", "Expert", "Career Guidance", "Bangalore"],
    ["U057", "Kavya", "Student", "ECE", "Scholarships MS Abroad SOP", "Higher Studies", "Higher Studies", "Intermediate", "Higher Studies", "Hyderabad"],
    ["U058", "Raghav", "Alumni", "ECE", "Scholarship Guidance MS Abroad Research", "Higher Studies Mentor", "Mentorship", "Expert", "Higher Studies", "Chennai"],
    ["U059", "Bhargavi", "Student", "IT", "Aptitude Coding Interview Resume", "Job Preparation", "Placement", "Beginner", "Career Guidance", "Vijayawada"],
    ["U060", "Vamsi", "Alumni", "IT", "Coding Interview Resume Job Search", "Software Career Mentor", "Mentorship", "Expert", "Career Guidance", "Pune"],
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

# Save generated dataset
data.to_csv("alumniconnect_ml_dataset.csv", index=False)


# =====================================================
# STEP 2: DATA PREPROCESSING / FEATURE ENGINEERING
# =====================================================

# Fill missing values if any
data = data.fillna("")

# Combine important profile features into one text column
data["ProfileText"] = (
    data["Department"] + " " +
    data["Skills"] + " " +
    data["CareerInterest"] + " " +
    data["Goal"] + " " +
    data["ExperienceLevel"] + " " +
    data["MentorshipArea"] + " " +
    data["Location"]
)

# Convert text to lowercase for consistency
data["ProfileText"] = data["ProfileText"].str.lower()


# =====================================================
# STEP 3: TF-IDF VECTORIZATION
# =====================================================

vectorizer = TfidfVectorizer(stop_words="english")
X = vectorizer.fit_transform(data["ProfileText"])


# =====================================================
# STEP 4: ELBOW METHOD TO SELECT BEST K
# =====================================================

inertia_values = []
k_values = range(2, 11)

for k in k_values:
    model = KMeans(n_clusters=k, random_state=42, n_init=10)
    model.fit(X)
    inertia_values.append(model.inertia_)

plt.figure(figsize=(8, 5))
plt.plot(k_values, inertia_values, marker="o")
plt.xlabel("Number of Clusters (K)")
plt.ylabel("Inertia / WCSS")
plt.title("Elbow Method for Selecting Optimal K")
plt.xticks(list(k_values))
plt.tight_layout()
plt.savefig("elbow_method.png")
plt.show()


# =====================================================
# STEP 5: APPLY K-MEANS CLUSTERING
# =====================================================

optimal_k = 5

kmeans = KMeans(n_clusters=optimal_k, random_state=42, n_init=10)
data["Cluster"] = kmeans.fit_predict(X)


# =====================================================
# STEP 6: CLUSTER LABELING
# =====================================================

cluster_labels = {
    0: "AI / ML / Data Science",
    1: "Web Development / Software Engineering",
    2: "Cybersecurity / Cloud / DevOps",
    3: "IoT / Embedded Systems / Electronics",
    4: "Career Guidance / Placement / Higher Studies",
}

data["ClusterName"] = data["Cluster"].map(cluster_labels)


# =====================================================
# STEP 7: SAVE FINAL SEGMENTED OUTPUT
# =====================================================

data.to_csv("segmented_users_output.csv", index=False)

print("\n===== AlumniConnect ML Case Study Result =====\n")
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

print("\nSegmented output saved as: segmented_users_output.csv")
print("Dataset saved as: alumniconnect_ml_dataset.csv")
print("Elbow graph saved as: elbow_method.png")


# =====================================================
# STEP 8: PCA VISUALIZATION
# =====================================================

pca = PCA(n_components=2, random_state=42)
X_pca = pca.fit_transform(X.toarray())

data["PCA1"] = X_pca[:, 0]
data["PCA2"] = X_pca[:, 1]

plt.figure(figsize=(9, 6))

for cluster in range(optimal_k):
    cluster_data = data[data["Cluster"] == cluster]
    plt.scatter(
        cluster_data["PCA1"],
        cluster_data["PCA2"],
        label=f"Cluster {cluster}"
    )

plt.xlabel("PCA Component 1")
plt.ylabel("PCA Component 2")
plt.title("User Segmentation Visualization using K-Means and PCA")
plt.legend()
plt.tight_layout()
plt.savefig("cluster_visualization.png")
plt.show()

print("Cluster visualization saved as: cluster_visualization.png")


# =====================================================
# STEP 9: CLUSTER DISTRIBUTION GRAPH
# =====================================================

cluster_counts = data["ClusterName"].value_counts()

plt.figure(figsize=(10, 5))
plt.bar(cluster_counts.index, cluster_counts.values)
plt.xlabel("Cluster Name")
plt.ylabel("Number of Users")
plt.title("Distribution of Users Across Clusters")
plt.xticks(rotation=30, ha="right")
plt.tight_layout()
plt.savefig("cluster_distribution.png")
plt.show()

print("Cluster distribution saved as: cluster_distribution.png")


# =====================================================
# STEP 10: SIMPLE MENTOR RECOMMENDATION LOGIC
# =====================================================

def recommend_alumni(student_name):
    student = data[
        (data["Name"].str.lower() == student_name.lower()) &
        (data["Role"] == "Student")
    ]

    if student.empty:
        return f"No student found with name: {student_name}"

    student_cluster = student.iloc[0]["Cluster"]
    student_cluster_name = student.iloc[0]["ClusterName"]

    recommended_alumni = data[
        (data["Role"] == "Alumni") &
        (data["Cluster"] == student_cluster)
    ]

    result = recommended_alumni[
        [
            "Name",
            "Department",
            "CareerInterest",
            "MentorshipArea",
            "Location",
            "ClusterName",
        ]
    ]

    print("\n===== Mentor Recommendation Result =====\n")
    print(f"Student Name: {student_name}")
    print(f"Student Cluster: {student_cluster_name}")
    print("\nRecommended Alumni Mentors:\n")
    print(result)

    result.to_csv(f"recommendations_for_{student_name}.csv", index=False)

    print(f"\nRecommendation file saved as: recommendations_for_{student_name}.csv")


# Example recommendation
recommend_alumni("Akhila")