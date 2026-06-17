"""
FastAPI ML Service for Alumina / AlumniConnect
Enhanced ML mentor recommendation engine using:
TF-IDF, K-Means clustering, cosine similarity, PCA, Elbow method,
Silhouette score, skill gap analysis, learning path, peer suggestions,
profile scoring, domain-wise dashboard summaries, and Hugging Face AI-generated insights.
"""

import os
import re
import json
import difflib
import logging
import urllib.request
import urllib.error
from collections import Counter, defaultdict
from contextlib import asynccontextmanager
from datetime import datetime
from typing import List, Optional, Dict, Any

import uvicorn
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

from dotenv import load_dotenv
from pymongo import MongoClient
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import silhouette_score
from sklearn.metrics.pairwise import cosine_similarity


# =====================================================
# SETUP
# =====================================================

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

load_dotenv(os.path.join("..", "backend", ".env"))

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "alumniconnect")
ML_SERVICE_URL = os.getenv("ML_SERVICE_URL", "http://localhost:8000")
HF_TOKEN = os.getenv("HF_TOKEN", "")
HF_URL = os.getenv("HF_URL", "https://router.huggingface.co/v1/chat/completions")
HF_MODEL = os.getenv("HF_MODEL", "openai/gpt-oss-120b:fastest")

STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(STATIC_DIR, exist_ok=True)


# =====================================================
# RESPONSE MODELS
# =====================================================

class RecommendationRequest(BaseModel):
    student_id: Optional[str] = None
    student_name: Optional[str] = None
    top_k: int = 3


class FeedbackRequest(BaseModel):
    mentor_id: str
    student_id: Optional[str] = None
    rating: int
    comment: Optional[str] = None


class LearningRecommendation(BaseModel):
    skill: str
    resource: str
    reason: Optional[str] = None
    priority: Optional[str] = None


class SkillGapItem(BaseModel):
    skill: str
    currentStatus: str
    whyImportant: str
    recommendedAction: str


class PeerSuggestion(BaseModel):
    name: str
    email: Optional[str] = None
    domain: Optional[str] = None
    branch: Optional[str] = None
    linkedinUrl: Optional[str] = None
    similarityScore: float
    commonInterests: List[str] = []
    collaborationReason: Optional[str] = None


class AlumniRecommendation(BaseModel):
    name: str
    email: Optional[str] = None
    domain: Optional[str] = None
    jobRole: Optional[str] = None
    branch: Optional[str] = None
    company: Optional[str] = None
    linkedinUrl: Optional[str] = None
    matchPercentage: float
    confidenceLevel: Optional[str] = None
    matchedKeywords: List[str] = []
    reason: str
    aiReason: Optional[str] = None
    clusterName: Optional[str] = None
    mentorQualityScore: Optional[float] = None
    finalScore: Optional[float] = None


class CareerPathRecommendation(BaseModel):
    domain: str
    path: List[str]
    reason: str


class ProfileScore(BaseModel):
    profileCompletenessScore: float
    profileImprovementScore: float
    profileStrength: str
    missingFields: List[str]
    improvementSuggestions: List[str]


class ModelEvaluation(BaseModel):
    selectedK: int
    bestKBySilhouette: Optional[int] = None
    silhouetteScore: Optional[float] = None
    clusterQuality: str
    explanation: str


class AIGeneratedInsights(BaseModel):
    careerPath: Optional[str] = None
    learningPath: Optional[str] = None
    skillGapExplanation: Optional[str] = None
    mentorRecommendationReason: Optional[str] = None
    nextSteps: Optional[str] = None
    source: Optional[str] = None


class RecommendationResponse(BaseModel):
    studentName: str
    studentId: Optional[str]
    matchedBy: str
    studentEmail: Optional[str]
    studentDomain: Optional[str]
    assignedCluster: str
    totalProfilesUsed: int
    totalStudents: int
    totalAlumni: int
    optimalK: int
    modelEvaluation: Optional[ModelEvaluation] = None
    profileScore: Optional[ProfileScore] = None
    domainSummary: Optional[List[dict]] = None
    finalSegmentedUsers: Optional[List[dict]]
    clusterSummary: List[dict]
    graphs: dict
    recommendations: List[AlumniRecommendation]
    skillGapAnalysis: Optional[List[SkillGapItem]] = None
    learningRecommendations: Optional[List[LearningRecommendation]] = None
    careerPathRecommendation: Optional[CareerPathRecommendation] = None
    aiGeneratedInsights: Optional[AIGeneratedInsights] = None
    studentPeers: Optional[List[PeerSuggestion]] = None


# =====================================================
# ML ENGINE
# =====================================================

class MLRecommendationEngine:
    def __init__(self):
        self.client = None
        self.db = None
        self.vectorizer = None
        self.kmeans = None
        self.data = None
        self.X = None
        self.profile_vectors = None
        self.mentor_quality_scores = {}
        self.initialized = False
        self.selected_k = 0
        self.silhouette_value = None
        self.best_k_by_silhouette = None
        self.silhouette_scores_by_k = {}

    # -----------------------------
    # MongoDB + data loading
    # -----------------------------

    def connect_mongodb(self):
        try:
            self.client = MongoClient(MONGO_URI)
            self.db = self.client[DATABASE_NAME]
            logger.info("✅ Connected to MongoDB")
            return True
        except Exception as e:
            logger.error(f"❌ MongoDB connection failed: {e}")
            return False

    def fetch_profiles(self):
        try:
            profiles_collection = self.db["profiles"]
            profiles = list(profiles_collection.find({}))

            if not profiles:
                logger.warning("⚠️ No profiles found in MongoDB")
                return pd.DataFrame()

            logger.info(f"✅ Fetched {len(profiles)} profiles from MongoDB")
            return self._convert_to_dataframe(profiles)
        except Exception as e:
            logger.error(f"❌ Error fetching profiles: {e}")
            return pd.DataFrame()

    def _list_to_text(self, value):
        if isinstance(value, list):
            cleaned = []
            for item in value:
                if isinstance(item, dict):
                    cleaned.extend([str(v) for v in item.values() if v])
                elif item:
                    cleaned.append(str(item))
            return " ".join(cleaned)
        return str(value or "")

    def _convert_to_dataframe(self, profiles):
        rows = []

        for profile in profiles:
            user_id = str(profile.get("_id", ""))

            rows.append({
                "UserID": user_id,
                "Identifier": profile.get("identifier", ""),
                "Name": profile.get("name", ""),
                "Email": profile.get("email", ""),
                "Role": profile.get("role", "student"),
                "Branch": profile.get("branch", ""),
                "Domain": profile.get("domain", ""),
                "Skills": self._list_to_text(profile.get("skills", [])),
                "Interests": self._list_to_text(profile.get("interests", [])),
                "Bio": profile.get("bio", ""),
                "Company": profile.get("company", ""),
                "JobRole": profile.get("jobRole", ""),
                "Experience": profile.get("experience", ""),
                "Projects": self._list_to_text(profile.get("projects", [])),
                "Certificates": self._list_to_text(profile.get("certificates", [])),
                "ResumeUrl": profile.get("resumeUrl", ""),
                "LinkedinUrl": profile.get("linkedinUrl", ""),
                "GithubUrl": profile.get("githubUrl", ""),
                "PortfolioUrl": profile.get("portfolioUrl", ""),
                "ProfileImage": profile.get("profileImage", ""),
                "MentorshipAvailable": profile.get("mentorshipAvailable", True),
            })

        df = pd.DataFrame(rows)
        df.reset_index(drop=True, inplace=True)
        return df

    def preprocess_data(self):
        if self.data is None or self.data.empty:
            return False

        self.data = self.data.fillna("")

        self.data["ProfileText"] = (
            self.data["Branch"].astype(str) + " " +
            self.data["Domain"].astype(str) + " " +
            self.data["Skills"].astype(str) + " " +
            self.data["Interests"].astype(str) + " " +
            self.data["Bio"].astype(str) + " " +
            self.data["Company"].astype(str) + " " +
            self.data["JobRole"].astype(str) + " " +
            self.data["Experience"].astype(str) + " " +
            self.data["Projects"].astype(str) + " " +
            self.data["Certificates"].astype(str)
        ).str.lower()

        logger.info("✅ Data preprocessed")
        return True

    # -----------------------------
    # Graphs
    # -----------------------------

    def _save_graph(self, filename):
        return os.path.join(STATIC_DIR, filename)

    def generate_elbow_graph(self):
        if self.X is None or self.X.shape[0] < 3:
            return None

        inertia_values = []
        max_k = min(10, self.X.shape[0] - 1)
        k_values = range(2, max_k + 1)

        for k in k_values:
            model = KMeans(n_clusters=k, random_state=42, n_init=10)
            model.fit(self.X)
            inertia_values.append(model.inertia_)

        plt.figure(figsize=(8, 5))
        plt.plot(list(k_values), inertia_values, marker="o")
        plt.xlabel("Number of Clusters (K)")
        plt.ylabel("Inertia / WCSS")
        plt.title("Elbow Method for Selecting K")
        plt.xticks(list(k_values))
        plt.tight_layout()
        path = self._save_graph("elbow_method.png")
        plt.savefig(path, dpi=140)
        plt.close()
        return path

    def generate_silhouette_graph(self):
        if not self.silhouette_scores_by_k:
            return None

        k_values = list(self.silhouette_scores_by_k.keys())
        scores = list(self.silhouette_scores_by_k.values())

        plt.figure(figsize=(8, 5))
        plt.plot(k_values, scores, marker="o")
        if self.best_k_by_silhouette:
            plt.axvline(self.best_k_by_silhouette, linestyle="--", label=f"Best K = {self.best_k_by_silhouette}")
            plt.legend()
        plt.xlabel("Number of Clusters (K)")
        plt.ylabel("Silhouette Score")
        plt.title("Silhouette Score by K")
        plt.xticks(k_values)
        plt.tight_layout()
        path = self._save_graph("silhouette_score.png")
        plt.savefig(path, dpi=140)
        plt.close()
        return path

    def generate_pca_visualization(self):
        if self.X is None or self.X.shape[0] < 2:
            return None

        pca = PCA(n_components=2, random_state=42)
        X_pca = pca.fit_transform(self.X.toarray())

        self.data["PCA1"] = X_pca[:, 0]
        self.data["PCA2"] = X_pca[:, 1]

        plt.figure(figsize=(10, 6))
        for cluster in sorted(self.data["Cluster"].unique()):
            cluster_data = self.data[self.data["Cluster"] == cluster]
            label = cluster_data.iloc[0]["ClusterName"]
            plt.scatter(
                cluster_data["PCA1"],
                cluster_data["PCA2"],
                label=f"Cluster {cluster}: {label}",
            )

        plt.xlabel("PCA Component 1")
        plt.ylabel("PCA Component 2")
        plt.title("PCA Visualization of User Clusters")
        plt.legend(fontsize=8)
        plt.tight_layout()
        path = self._save_graph("cluster_visualization.png")
        plt.savefig(path, dpi=140)
        plt.close()
        return path

    def generate_cluster_distribution(self):
        if self.data is None or self.data.empty:
            return None

        cluster_counts = (
            self.data.groupby(["Cluster", "ClusterName"])
            .size()
            .reset_index(name="Count")
        )
        labels = [f"C{row.Cluster}: {row.ClusterName}" for _, row in cluster_counts.iterrows()]

        plt.figure(figsize=(11, 6))
        plt.bar(labels, cluster_counts["Count"].tolist())
        plt.xlabel("Cluster")
        plt.ylabel("Number of Profiles")
        plt.title("Distribution of Profiles Across K-Means Clusters")
        plt.xticks(rotation=30, ha="right")
        plt.tight_layout()
        path = self._save_graph("cluster_distribution.png")
        plt.savefig(path, dpi=140)
        plt.close()
        return path

    def _build_graph_urls(self, base_url=None):
        base = (base_url or ML_SERVICE_URL).rstrip("/")
        cache_key = int(datetime.utcnow().timestamp())
        return {
            "elbowGraph": f"{base}/static/elbow_method.png?v={cache_key}",
            "silhouetteGraph": f"{base}/static/silhouette_score.png?v={cache_key}",
            "pcaGraph": f"{base}/static/cluster_visualization.png?v={cache_key}",
            "clusterDistributionGraph": f"{base}/static/cluster_distribution.png?v={cache_key}",
        }

    # -----------------------------
    # Model training + evaluation
    # -----------------------------

    def _choose_k(self):
        """
        Select the final K value using Silhouette Score when available.

        This avoids over-clustering small demo datasets. Earlier the model used
        up to 5 clusters, which created tiny one-person clusters and produced a
        weak Silhouette Score. Now the displayed Selected K uses the best K found
        during Silhouette evaluation.
        """
        n = len(self.data)
        if n < 2:
            return 0

        if self.best_k_by_silhouette:
            return int(self.best_k_by_silhouette)

        # Safe fallback for small demo datasets.
        if n >= 6:
            return 3

        return min(2, n)

    def _calculate_silhouette_scores(self):
        self.silhouette_scores_by_k = {}
        self.silhouette_value = None
        self.best_k_by_silhouette = None

        if self.X is None or self.X.shape[0] < 4:
            return

        max_k = min(10, self.X.shape[0] - 1)
        X_dense = self.X.toarray()

        for k in range(2, max_k + 1):
            try:
                model = KMeans(n_clusters=k, random_state=42, n_init=10)
                labels = model.fit_predict(self.X)
                if len(set(labels)) < 2 or len(set(labels)) >= len(labels):
                    continue
                score = float(silhouette_score(X_dense, labels))
                self.silhouette_scores_by_k[k] = round(score, 4)
            except Exception as e:
                logger.warning(f"Silhouette failed for k={k}: {e}")

        if self.silhouette_scores_by_k:
            self.best_k_by_silhouette = max(
                self.silhouette_scores_by_k,
                key=self.silhouette_scores_by_k.get
            )

    def _cluster_quality_label(self, score):
        if score is None:
            return "Not available"
        if score >= 0.50:
            return "Good"
        if score >= 0.25:
            return "Moderate"
        return "Weak"

    def train_model(self):
        try:
            if self.data.empty or len(self.data) < 2:
                logger.warning("⚠️ Insufficient data for training")
                return False

            self.vectorizer = TfidfVectorizer(max_features=700, stop_words="english")
            self.X = self.vectorizer.fit_transform(self.data["ProfileText"])
            self.profile_vectors = self.X

            self._calculate_silhouette_scores()

            self.selected_k = self._choose_k()
            if self.selected_k <= 0:
                return False

            self.kmeans = KMeans(n_clusters=self.selected_k, random_state=42, n_init=10)
            self.data["Cluster"] = self.kmeans.fit_predict(self.X)

            # Selected K silhouette value
            if self.X.shape[0] > self.selected_k and self.selected_k >= 2:
                try:
                    labels = self.data["Cluster"].tolist()
                    if len(set(labels)) >= 2 and len(set(labels)) < len(labels):
                        self.silhouette_value = round(
                            float(silhouette_score(self.X.toarray(), labels)),
                            4
                        )
                except Exception as e:
                    logger.warning(f"Selected-K silhouette failed: {e}")
                    self.silhouette_value = None

            self._assign_cluster_names()

            self.generate_elbow_graph()
            self.generate_silhouette_graph()
            self.generate_pca_visualization()
            self.generate_cluster_distribution()

            logger.info(f"✅ Model trained with {self.selected_k} clusters")
            return True

        except Exception as e:
            logger.error(f"❌ Model training failed: {e}")
            return False

    def _assign_cluster_names(self):
        domain_keywords = {
            "AI / ML / Data Science": [
                "machine", "learning", "ai", "data", "science", "analytics",
                "python", "statistics", "modeling", "visualization", "sql"
            ],
            "Web Development": [
                "react", "frontend", "javascript", "web", "node", "html",
                "css", "mongodb", "express", "fullstack", "backend"
            ],
            "Cybersecurity": [
                "security", "cyber", "network", "linux", "hacking",
                "cryptography", "penetration", "ethical"
            ],
            "IoT / Embedded Systems": [
                "iot", "embedded", "vlsi", "arduino", "microcontroller",
                "electronics", "sensor"
            ],
            "Career Guidance / Placement": [
                "resume", "interview", "placement", "career", "gre",
                "guidance", "mentorship"
            ],
        }

        base_names = {}

        for cluster in sorted(self.data["Cluster"].unique()):
            cluster_data = self.data[self.data["Cluster"] == cluster]
            combined_text = " ".join(cluster_data["ProfileText"].tolist())

            scores = {
                domain: sum(combined_text.count(keyword) for keyword in keywords)
                for domain, keywords in domain_keywords.items()
            }

            best_name = max(scores, key=scores.get)
            if scores[best_name] == 0:
                domains = [
                    str(d).strip()
                    for d in cluster_data["Domain"].tolist()
                    if str(d).strip()
                ]
                best_name = Counter(domains).most_common(1)[0][0] if domains else "General / Mixed Profile"

            base_names[int(cluster)] = best_name

        # Avoid duplicate cluster display names.
        grouped = defaultdict(list)
        for cluster, name in base_names.items():
            grouped[name].append(cluster)

        final_names = {}
        for name, clusters in grouped.items():
            clusters = sorted(clusters)
            if len(clusters) == 1:
                final_names[clusters[0]] = name
            else:
                for pos, cluster in enumerate(clusters):
                    suffix = chr(ord("A") + pos)
                    final_names[cluster] = f"{name} - Group {suffix}"

        self.data["ClusterName"] = self.data["Cluster"].map(final_names)
        self.data["ClusterBaseName"] = self.data["Cluster"].map(base_names)
        logger.info("✅ Cluster names assigned with duplicate-name handling")

    def initialize(self):
        if not self.connect_mongodb():
            return False

        self.data = self.fetch_profiles()
        if self.data.empty:
            return False

        self._load_feedback()

        if not self.preprocess_data():
            return False

        if not self.train_model():
            return False

        self.initialized = True
        logger.info("🚀 ML Engine initialized successfully")
        return True

    # -----------------------------
    # Text / keyword helpers
    # -----------------------------

    def _clean_words(self, text):
        text = str(text or "").lower()
        text = re.sub(r"[^a-zA-Z0-9\s]", " ", text)

        stop_words = {
            "and", "or", "the", "is", "are", "for", "to", "with", "in",
            "on", "of", "a", "an", "as", "by", "at", "from", "this", "that",
            "into", "using", "about", "profile", "student", "alumni"
        }

        return {
            word for word in text.split()
            if word not in stop_words and len(word) > 2
        }

    def _matched_keywords(self, student_profile, alumni_profile, limit=8):
        student_words = self._clean_words(student_profile)
        alumni_words = self._clean_words(alumni_profile)
        common = sorted(student_words.intersection(alumni_words))
        priority = [
            "python", "machine", "learning", "data", "science", "sql",
            "react", "javascript", "web", "security", "network", "linux",
            "analytics", "visualization"
        ]

        common_sorted = sorted(
            common,
            key=lambda word: (0 if word in priority else 1, word)
        )
        return common_sorted[:limit]

    def _confidence_label(self, match_percentage):
        if match_percentage >= 60:
            return "Strong Match"
        if match_percentage >= 35:
            return "Moderate Match"
        if match_percentage >= 15:
            return "Exploratory Match"

        # For fallback mentor recommendations, avoid showing "Weak Match" in the
        # UI. "Exploratory Match" sounds more professional for demo purposes.
        return "Exploratory Match"

    def _generate_reason(self, student_row, alumni_row, matched_keywords):
        student_domain = str(student_row.get("Domain", "") or "").strip()
        alumni_domain = str(alumni_row.get("Domain", "") or "").strip()
        job_role = str(alumni_row.get("JobRole", "") or "").strip()
        company = str(alumni_row.get("Company", "") or "").strip()

        if matched_keywords:
            keyword_text = ", ".join(matched_keywords[:5])
            if student_domain and alumni_domain and student_domain.lower() == alumni_domain.lower():
                return (
                    f"{alumni_row['Name']} is recommended because both profiles align with "
                    f"{student_domain} and share keywords such as {keyword_text}. "
                    f"The alumni role {job_role or 'mentor'}"
                    f"{f' at {company}' if company else ''} supports this career direction."
                )
            return (
                f"{alumni_row['Name']} is recommended because the profile has related skills "
                f"and matching keywords such as {keyword_text}."
            )

        return (
            f"{alumni_row['Name']} is included as an additional available alumni mentor "
            f"based on TF-IDF profile similarity, mentor availability, and fallback ranking."
        )

    # -----------------------------
    # Feedback
    # -----------------------------

    def _load_feedback(self):
        self.mentor_quality_scores = {}
        if self.db is None:
            return

        try:
            feedback_collection = self.db["mentor_feedback"]
            feedback_docs = list(feedback_collection.find({}))
        except Exception:
            feedback_docs = []

        score_totals = {}
        score_counts = {}

        for doc in feedback_docs:
            mentor_id = str(doc.get("mentor_id", ""))
            rating = doc.get("rating")
            if not mentor_id or rating is None:
                continue
            score_totals[mentor_id] = score_totals.get(mentor_id, 0.0) + float(rating)
            score_counts[mentor_id] = score_counts.get(mentor_id, 0) + 1

        for mentor_id, total in score_totals.items():
            # Convert 1-5 rating to 0-100 scale.
            self.mentor_quality_scores[mentor_id] = round((total / score_counts[mentor_id]) * 20, 2)

    def _mentor_quality_score(self, mentor_id):
        return float(self.mentor_quality_scores.get(str(mentor_id), 50.0))

    def submit_mentor_feedback(self, mentor_id, student_id, rating, comment=None):
        if self.db is None:
            raise ValueError("Database connection is required for feedback submission")

        if rating < 1 or rating > 5:
            raise ValueError("Rating must be between 1 and 5")

        feedback_collection = self.db["mentor_feedback"]
        feedback_doc = {
            "mentor_id": str(mentor_id),
            "student_id": str(student_id) if student_id else None,
            "rating": int(rating),
            "comment": comment or "",
            "submittedAt": datetime.utcnow(),
        }
        feedback_collection.insert_one(feedback_doc)
        self._load_feedback()
        return feedback_doc

    # -----------------------------
    # Learning path / skill gaps
    # -----------------------------

    def _extract_skill_tokens(self, text):
        """Return only useful technical/career-skill tokens.

        This prevents words such as mentorship, career, resume, placement,
        internships, and interview from being treated as skill gaps.
        """
        tokens = self._clean_words(text)

        non_skill_tokens = {
            "mentor", "mentors", "mentorship", "guidance", "career",
            "placement", "placements", "internship", "internships",
            "resume", "interview", "interviews", "job", "jobs",
            "student", "students", "alumni", "profile", "profiles",
            "learning", "learn", "beginner", "advanced", "project",
            "projects", "support", "help", "college", "university",
            "cse", "ece", "eee", "it", "information", "technology"
        }

        technical_tokens = {
            # Data / AI
            "python", "sql", "statistics", "statistical", "analytics",
            "analysis", "visualization", "tableau", "powerbi", "excel",
            "pandas", "numpy", "scikit", "sklearn", "tensorflow",
            "pytorch", "machine", "data", "science", "models",
            "modeling", "regression", "classification", "nlp", "deep",
            # Web / software
            "html", "css", "javascript", "typescript", "react",
            "node", "express", "mongodb", "backend", "frontend",
            "fullstack", "api", "apis", "git", "github",
            # Cloud / DevOps
            "cloud", "aws", "azure", "gcp", "linux", "docker",
            "kubernetes", "terraform", "devops", "cicd", "ci", "cd",
            "networking", "serverless", "lambda", "ec2", "s3",
            # Cybersecurity
            "cybersecurity", "security", "network", "firewall",
            "cryptography", "penetration", "ethical", "hacking", "owasp",
            # Embedded / IoT
            "iot", "embedded", "arduino", "microcontroller", "vlsi",
            "electronics", "sensor"
        }

        # Keep known technical tokens and common multi-domain technical words.
        filtered = {
            token for token in tokens
            if token not in non_skill_tokens and (
                token in technical_tokens or len(token) > 3
            )
        }

        return filtered

    def _top_skills_for_cluster(self, cluster, top_n=12):
        cluster_data = self.data[self.data["Cluster"] == cluster]
        skill_tokens = Counter()

        for skills_text in cluster_data["Skills"].astype(str).tolist():
            skill_tokens.update(self._extract_skill_tokens(skills_text))

        # Add domain/profile text backup when skills are sparse.
        if not skill_tokens:
            for profile_text in cluster_data["ProfileText"].astype(str).tolist():
                skill_tokens.update(self._extract_skill_tokens(profile_text))

        return [skill for skill, _ in skill_tokens.most_common(top_n)]

    def _learning_resource_for_skill(self, skill, domain=""):
        skill_l = str(skill).lower()
        domain_l = str(domain).lower()

        resources = {
            "python": "Build one Python mini-project using pandas, NumPy, and data visualization.",
            "machine": "Complete a beginner machine learning module covering regression, classification, and model evaluation.",
            "learning": "Practice supervised learning concepts using a small dataset and document your results.",
            "data": "Take a data analytics path covering SQL, Excel/Power BI, and dashboard storytelling.",
            "analytics": "Create a dashboard project and explain business insights from the data.",
            "visualization": "Learn Matplotlib, Seaborn concepts, Power BI, or Tableau and build one dashboard.",
            "sql": "Practice SQL joins, grouping, filtering, and window functions using sample databases.",
            "react": "Build a React project using components, hooks, routing, and API integration.",
            "javascript": "Practice JavaScript ES6 concepts and build a small frontend feature.",
            "web": "Create a responsive web page and connect it with a backend API.",
            "mongodb": "Practice CRUD operations, schema design, and MongoDB aggregation basics.",
            "security": "Study cybersecurity fundamentals, secure coding, and OWASP Top 10.",
            "network": "Review networking fundamentals such as TCP/IP, DNS, routing, and firewalls.",
            "linux": "Practice Linux commands, permissions, shell scripting, and system logs.",
        }

        for key, resource in resources.items():
            if key in skill_l:
                return resource

        if "data" in domain_l or "ai" in domain_l:
            return f"Add {skill} to a data science project and explain how it improves model or analysis quality."
        if "web" in domain_l:
            return f"Use {skill} in a small full-stack feature and add it to your portfolio."
        if "cyber" in domain_l or "security" in domain_l:
            return f"Practice {skill} through a basic security lab or documented case study."

        return f"Complete one beginner resource and one mini-project to strengthen your {skill} skill."

    def _build_skill_gap_analysis(self, student_row):
        student_skills = self._extract_skill_tokens(student_row.get("Skills", ""))
        cluster_id = student_row.get("Cluster")
        domain = student_row.get("Domain", "")

        if cluster_id is None:
            return []

        common_cluster_skills = self._top_skills_for_cluster(cluster_id, top_n=15)
        missing_skills = [skill for skill in common_cluster_skills if skill not in student_skills]

        skill_gaps = []
        for skill in missing_skills[:6]:
            skill_gaps.append({
                "skill": skill.title(),
                "currentStatus": "Not strongly highlighted in profile",
                "whyImportant": f"{skill.title()} appears frequently in your cluster and can improve your mentor match quality.",
                "recommendedAction": self._learning_resource_for_skill(skill, domain),
            })

        if not skill_gaps:
            skill_gaps.append({
                "skill": "Portfolio Documentation",
                "currentStatus": "Can be improved",
                "whyImportant": "A stronger project explanation improves mentor matching and recruiter visibility.",
                "recommendedAction": "Add one project description with tools used, problem solved, and measurable outcome.",
            })

        return skill_gaps

    def _build_learning_recommendations(self, student_row):
        skill_gaps = self._build_skill_gap_analysis(student_row)
        recs = []

        for index, gap in enumerate(skill_gaps[:5]):
            priority = "High" if index < 2 else "Medium"
            recs.append({
                "skill": gap["skill"],
                "resource": gap["recommendedAction"],
                "reason": gap["whyImportant"],
                "priority": priority,
            })

        return recs

    def _career_path_for_domain(self, domain, cluster_name):
        text = f"{domain} {cluster_name}".lower()

        if any(k in text for k in ["cloud", "aws", "azure", "devops", "kubernetes", "docker", "terraform"]):
            return {
                "domain": domain or "Cloud Computing",
                "path": ["Cloud Support Associate", "Cloud Engineer", "DevOps Engineer", "Cloud Solutions Architect"],
                "reason": "This path matches cloud computing skills and supports growth into cloud infrastructure, DevOps, automation, and architecture roles.",
            }

        if any(k in text for k in ["data", "machine", "ai", "analytics", "science"]):
            return {
                "domain": domain or "AI / ML / Data Science",
                "path": ["Data Analyst", "Data Scientist", "Machine Learning Engineer"],
                "reason": "This path matches the student's data-oriented profile and the cluster's AI/ML/Data Science skill pattern.",
            }

        if any(k in text for k in ["web", "react", "javascript", "software"]):
            return {
                "domain": domain or "Web Development",
                "path": ["Frontend Developer", "Full Stack Developer", "Software Engineer"],
                "reason": "This path fits a web development profile with frontend, backend, and full-stack growth opportunities.",
            }

        if any(k in text for k in ["cyber", "security", "network", "linux"]):
            return {
                "domain": domain or "Cybersecurity",
                "path": ["Security Analyst", "Cybersecurity Engineer", "Penetration Tester"],
                "reason": "This path aligns with security, networking, Linux, and ethical hacking related profile signals.",
            }

        if any(k in text for k in ["iot", "embedded", "vlsi", "electronics"]):
            return {
                "domain": domain or "IoT / Embedded Systems",
                "path": ["Embedded Systems Intern", "IoT Developer", "Embedded Systems Engineer"],
                "reason": "This path aligns with hardware, sensors, microcontrollers, and embedded systems interests.",
            }

        return {
            "domain": domain or "General Technology",
            "path": ["Technical Intern", "Junior Developer / Analyst", "Specialized Engineer"],
            "reason": "This general path is suggested because the profile has mixed or limited domain information.",
        }

    # -----------------------------
    # Hugging Face AI insights
    # -----------------------------

    def _clean_ai_generated_text(self, text):
        if not text:
            return ""

        cleaned = str(text)
        cleaned = re.sub(r"```[\s\S]*?```", "", cleaned)
        cleaned = re.sub(r"^#{1,6}\s*", "", cleaned, flags=re.MULTILINE)
        cleaned = re.sub(r"[*_~`|]", "", cleaned)
        cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
        cleaned = re.sub(r"[ \t]{2,}", " ", cleaned)
        return cleaned.strip()

    def _call_hugging_face_chat(self, prompt):
        """
        Calls the same Hugging Face chat-completions style API used by the app chatbot.
        If the token/model is missing or Hugging Face fails, it returns None so the
        ML service can still show normal ML results.
        """
        if not HF_TOKEN:
            logger.warning("HF_TOKEN missing. Skipping AI-generated insights.")
            return None

        payload = {
            "model": HF_MODEL,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are Alumina Career Guide. Generate practical, personalized, "
                        "beginner-friendly career guidance using the student profile first. "
                        "Student domain, skills, interests, bio, and profile details are the primary source. "
                        "ML cluster and mentor scores are secondary context only. "
                        "If student domain and ML cluster are different, prioritize the student domain. "
                        "Do not invent fake scores, fake people, fake companies, or unrelated career paths. "
                        "Do not say you are an AI model. Use simple English."
                    ),
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            "temperature": 0.45,
            "max_tokens": 900,
        }

        data = json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(
            HF_URL,
            data=data,
            headers={
                "Authorization": f"Bearer {HF_TOKEN}",
                "Content-Type": "application/json",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                body = json.loads(response.read().decode("utf-8"))
                raw_text = body.get("choices", [{}])[0].get("message", {}).get("content", "")
                return self._clean_ai_generated_text(raw_text)
        except urllib.error.HTTPError as e:
            error_body = e.read().decode("utf-8", errors="ignore")
            logger.error(f"Hugging Face HTTP error: {e.code} - {error_body}")
            return None
        except Exception as e:
            logger.error(f"Hugging Face AI insight generation failed: {e}")
            return None

    def _fallback_ai_insights(self, student_row, recommendations_sorted, skill_gap_analysis, learning_recommendations, career_path):
        top_mentor = recommendations_sorted[0] if recommendations_sorted else {}
        missing_skills = [gap.get("skill", "") for gap in skill_gap_analysis[:5] if gap.get("skill")]
        learning_steps = [rec.get("resource", "") for rec in learning_recommendations[:4] if rec.get("resource")]

        return {
            "careerPath": (
                f"Based on the ML cluster '{student_row.get('ClusterName', '')}', a suitable path is: "
                f"{' → '.join(career_path.get('path', []))}."
            ),
            "learningPath": " Focus on: " + "; ".join(learning_steps) if learning_steps else "Build one project and update your profile with skills, projects, and LinkedIn.",
            "skillGapExplanation": "Important missing skills to improve matching: " + ", ".join(missing_skills) if missing_skills else "Your current skills are close to the cluster requirements. Keep adding projects.",
            "mentorRecommendationReason": (
                f"{top_mentor.get('name', 'The top mentor')} is recommended because of profile similarity, "
                f"matched keywords, mentor availability, and the ML final score."
            ),
            "nextSteps": "Update profile skills, complete one mini project, and contact the recommended alumni mentor for guidance.",
            "source": "Fallback ML rule-based summary because Hugging Face was unavailable.",
        }

    def _build_ai_generated_insights(self, student_row, recommendations_sorted, skill_gap_analysis, learning_recommendations, career_path):
        top_alumni_text = []
        for rec in recommendations_sorted[:3]:
            top_alumni_text.append(
                f"- {rec.get('name', '')}: {rec.get('matchPercentage', 0)}% match, "
                f"{rec.get('confidenceLevel', '')}, role: {rec.get('jobRole', '')}, "
                f"company: {rec.get('company', '')}, matched keywords: {', '.join(rec.get('matchedKeywords', []))}"
            )

        skill_gap_text = []
        for gap in skill_gap_analysis[:6]:
            skill_gap_text.append(
                f"- {gap.get('skill', '')}: {gap.get('currentStatus', '')}. Action: {gap.get('recommendedAction', '')}"
            )

        learning_text = []
        for rec in learning_recommendations[:5]:
            learning_text.append(
                f"- {rec.get('skill', '')} ({rec.get('priority', '')} priority): {rec.get('resource', '')}"
            )

        prompt = f"""
Student profile:
Name: {student_row.get('Name', '')}
Email: {student_row.get('Email', '')}
Domain: {student_row.get('Domain', '')}
Branch: {student_row.get('Branch', '')}
Skills: {student_row.get('Skills', '')}
Interests: {student_row.get('Interests', '')}
Bio: {student_row.get('Bio', '')}
Assigned ML cluster: {student_row.get('ClusterName', '')}

ML calculated career path fallback:
Domain: {career_path.get('domain', '')}
Path: {' → '.join(career_path.get('path', []))}
Reason: {career_path.get('reason', '')}

ML skill gaps:
{chr(10).join(skill_gap_text) if skill_gap_text else 'No major skill gaps found.'}

ML learning recommendations:
{chr(10).join(learning_text) if learning_text else 'No learning recommendations found.'}

Top alumni recommendations calculated by ML:
{chr(10).join(top_alumni_text) if top_alumni_text else 'No alumni recommendations found.'}

Important rules:
- Base the guidance mainly on the student profile: domain, skills, interests, bio, branch, and current profile gaps.
- Use the ML cluster only as secondary context.
- If Domain and Assigned ML cluster are different, prioritize Domain.
- For Cloud Computing, focus on cloud career steps such as Cloud Support Associate, Cloud Engineer, DevOps Engineer, Cloud Solutions Architect, AWS/Azure, Linux, Docker, Kubernetes, Terraform, CI/CD, and cloud security.
- Do not force Web Development skills unless they clearly support the student's domain.
- Do not mention any alumni names other than the alumni listed above.
- Do not create new people, companies, scores, or certifications.
- Keep each section concise.

Generate personalized output in this exact format:
Career Path:
<give a specific career path for this student's domain and current profile.>

Learning Path:
<give 4 to 6 learning steps based on the student's domain, current skills, and missing profile skills.>

Skill Gap Explanation:
<explain the most important missing skills for this student's domain and why they matter.>

Mentor Recommendation Reason:
<explain why the listed alumni are useful mentors based on the ML scores, roles, skills, and matched keywords.>

Next Steps:
<give 3 practical next steps for the student inside Alumina.>
""".strip()

        ai_text = self._call_hugging_face_chat(prompt)

        if not ai_text:
            return self._fallback_ai_insights(
                student_row,
                recommendations_sorted,
                skill_gap_analysis,
                learning_recommendations,
                career_path,
            )

        def section(name, next_names):
            start_pattern = rf"{name}\s*:"
            start = re.search(start_pattern, ai_text, re.IGNORECASE)
            if not start:
                return ""
            start_index = start.end()
            end_index = len(ai_text)
            for next_name in next_names:
                next_match = re.search(rf"\n\s*{next_name}\s*:", ai_text[start_index:], re.IGNORECASE)
                if next_match:
                    end_index = start_index + next_match.start()
                    break
            return ai_text[start_index:end_index].strip()

        return {
            "careerPath": section("Career Path", ["Learning Path", "Skill Gap Explanation", "Mentor Recommendation Reason", "Next Steps"]),
            "learningPath": section("Learning Path", ["Skill Gap Explanation", "Mentor Recommendation Reason", "Next Steps"]),
            "skillGapExplanation": section("Skill Gap Explanation", ["Mentor Recommendation Reason", "Next Steps"]),
            "mentorRecommendationReason": section("Mentor Recommendation Reason", ["Next Steps"]),
            "nextSteps": section("Next Steps", []),
            "source": f"Generated using Hugging Face model: {HF_MODEL}",
        }

    def _fallback_ai_reason_for_recommendation(self, student_row, recommendation):
        matched_keywords = recommendation.get("matchedKeywords", []) or []
        keyword_text = ", ".join(matched_keywords[:5])

        student_name = str(student_row.get("Name", "the student") or "the student")
        student_domain = str(student_row.get("Domain", "") or "").strip()

        alumni_name = recommendation.get("name", "This alumni")
        alumni_role = recommendation.get("jobRole", "mentor") or "mentor"
        alumni_company = recommendation.get("company", "") or ""
        alumni_domain = recommendation.get("domain", "") or ""
        match_percentage = recommendation.get("matchPercentage", 0)

        role_text = alumni_role
        if alumni_company:
            role_text += f" at {alumni_company}"

        same_domain = (
            student_domain and alumni_domain and
            student_domain.strip().lower() == alumni_domain.strip().lower()
        )

        if keyword_text:
            if same_domain:
                return (
                    f"{alumni_name} is recommended for {student_name} because the {role_text} profile "
                    f"aligns with {student_domain} and shares keywords such as {keyword_text}. "
                    f"The {match_percentage}% match score supports this recommendation."
                )

            return (
                f"{alumni_name} is recommended for {student_name} as an exploratory mentor because the profile "
                f"shares keywords such as {keyword_text}. The {match_percentage}% match score shows this is a limited match, "
                f"so this mentor is useful mainly for broader technical guidance."
            )

        return (
            f"{alumni_name} is included as an exploratory mentor for {student_name} based on ML profile similarity "
            f"and mentor availability. This is a lower-confidence recommendation, so same-domain mentors should be prioritized first."
        )

    def _build_ai_reason_for_recommendation(self, student_row, recommendation):
        prompt = f"""
Student profile:
Name: {student_row.get('Name', '')}
Domain: {student_row.get('Domain', '')}
Branch: {student_row.get('Branch', '')}
Skills: {student_row.get('Skills', '')}
Interests: {student_row.get('Interests', '')}
Bio: {student_row.get('Bio', '')}
Assigned ML cluster: {student_row.get('ClusterName', '')}

Recommended alumni profile:
Name: {recommendation.get('name', '')}
Domain: {recommendation.get('domain', '')}
Job role: {recommendation.get('jobRole', '')}
Company: {recommendation.get('company', '')}
Branch: {recommendation.get('branch', '')}
Match percentage: {recommendation.get('matchPercentage', 0)}%
Confidence level: {recommendation.get('confidenceLevel', '')}
Matched keywords: {', '.join(recommendation.get('matchedKeywords', []))}

Write one short recommendation reason for this alumni only.
Rules:
- Mention only this alumni: {recommendation.get('name', '')}.
- Do not mention any other alumni names.
- Base the reason on the student profile, alumni role/domain, match percentage, and matched keywords.
- If the alumni domain is different from the student domain or the match is below 10%, call it an exploratory/limited match.
- Do not falsely say different domains align.
- Keep it 2 to 3 sentences.
- Simple English.
- No headings, no bullets, no markdown.
""".strip()

        ai_text = self._call_hugging_face_chat(prompt)
        if not ai_text:
            return self._fallback_ai_reason_for_recommendation(student_row, recommendation)

        cleaned = " ".join(ai_text.split())

        # Guardrail: if the model accidentally mentions other recommended alumni,
        # fall back to a safe single-alumni reason.
        current_name = str(recommendation.get("name", "")).lower()
        for other in ["rahul", "tharuni", "priya", "arjun", "akila", "akhila", "lisa", "rishitha", "teja"]:
            if other in cleaned.lower() and other not in current_name:
                return self._fallback_ai_reason_for_recommendation(student_row, recommendation)

        return cleaned

    def _add_ai_reasons_to_recommendations(self, student_row, recommendations_sorted):
        updated = []
        for recommendation in recommendations_sorted:
            rec_copy = dict(recommendation)
            rec_copy["aiReason"] = self._build_ai_reason_for_recommendation(student_row, rec_copy)
            updated.append(rec_copy)
        return updated

    # -----------------------------
    # Peers
    # -----------------------------

    def _build_student_peers(self, student_index, top_k=5):
        student_row = self.data.loc[student_index]
        student_vector = self.X[student_index]
        all_student_rows = self.data[self.data["Role"].str.lower() == "student"].copy()
        all_student_indices = all_student_rows.index.tolist()

        if len(all_student_indices) <= 1:
            return []

        similarity_scores = cosine_similarity(student_vector, self.X[all_student_indices])[0]
        sorted_indices = sorted(
            zip(all_student_indices, similarity_scores),
            key=lambda item: item[1],
            reverse=True,
        )

        student_skills = self._extract_skill_tokens(student_row.get("Skills", ""))
        student_domain = str(student_row.get("Domain", "") or "").strip()

        peers = []
        for idx, score in sorted_indices:
            if idx == student_index:
                continue
            if len(peers) >= top_k:
                break

            peer = self.data.loc[idx]
            peer_skills = self._extract_skill_tokens(peer.get("Skills", ""))
            common_interests = sorted(list(student_skills.intersection(peer_skills)))[:8]
            peer_domain = str(peer.get("Domain", "") or "").strip()

            if common_interests:
                reason = f"Good peer for collaboration because both profiles share: {', '.join(common_interests[:4])}."
            elif student_domain and peer_domain and student_domain.lower() == peer_domain.lower():
                reason = f"Good peer for networking because both profiles are connected to {student_domain}."
            else:
                reason = "Suggested as a nearby peer based on TF-IDF profile similarity."

            peers.append({
                "name": peer["Name"],
                "email": peer.get("Email", ""),
                "domain": peer.get("Domain", ""),
                "branch": peer.get("Branch", ""),
                "linkedinUrl": peer.get("LinkedinUrl", ""),
                "similarityScore": round(float(score) * 100, 2),
                "commonInterests": common_interests,
                "collaborationReason": reason,
            })

        return peers

    # -----------------------------
    # Profile scoring + summaries
    # -----------------------------

    def _profile_score(self, row):
        fields = [
            ("Name", 8, "Name"),
            ("Email", 8, "Email"),
            ("Branch", 8, "Branch"),
            ("Domain", 14, "Domain"),
            ("Skills", 18, "Skills"),
            ("Interests", 8, "Interests"),
            ("Bio", 14, "Bio"),
            ("LinkedinUrl", 8, "LinkedIn URL"),
            ("Projects", 8, "Projects"),
            ("ResumeUrl", 6, "Resume"),
        ]

        score = 0
        missing = []

        for field, weight, label in fields:
            value = row.get(field, "")
            has_value = bool(str(value).strip())
            if field in ["Skills", "Interests", "Projects"]:
                has_value = bool(str(value).strip())
            if has_value:
                score += weight
            else:
                missing.append(label)

        score = min(100, round(float(score), 2))
        improvement_score = round(100 - score, 2)

        if score >= 85:
            strength = "Excellent"
        elif score >= 65:
            strength = "Strong"
        elif score >= 40:
            strength = "Intermediate"
        else:
            strength = "Beginner"

        suggestions = []
        for field in missing[:5]:
            suggestions.append(f"Add {field} to improve recommendation accuracy and profile visibility.")

        if not suggestions:
            suggestions.append("Profile is strong. Keep adding updated projects and achievements.")

        return {
            "profileCompletenessScore": score,
            "profileImprovementScore": improvement_score,
            "profileStrength": strength,
            "missingFields": missing,
            "improvementSuggestions": suggestions,
        }

    def _build_domain_summary(self):
        summaries = []

        for domain, domain_data in self.data.copy().assign(
            DomainClean=self.data["Domain"].replace("", "Not Provided")
        ).groupby("DomainClean"):
            completion_scores = [self._profile_score(row)["profileCompletenessScore"] for _, row in domain_data.iterrows()]
            summaries.append({
                "domain": str(domain).title(),
                "totalProfiles": int(len(domain_data)),
                "students": int(len(domain_data[domain_data["Role"].str.lower() == "student"])),
                "alumni": int(len(domain_data[domain_data["Role"].str.lower() == "alumni"])),
                "averageProfileCompleteness": round(float(np.mean(completion_scores)), 2) if completion_scores else 0,
            })

        return sorted(summaries, key=lambda item: item["totalProfiles"], reverse=True)

    def _build_cluster_summary(self):
        summary = []
        for cluster in sorted(self.data["Cluster"].unique()):
            cluster_data = self.data[self.data["Cluster"] == cluster]
            summary.append({
                "cluster": int(cluster),
                "clusterName": cluster_data.iloc[0]["ClusterName"],
                "baseClusterName": cluster_data.iloc[0].get("ClusterBaseName", cluster_data.iloc[0]["ClusterName"]),
                "totalProfiles": int(len(cluster_data)),
                "students": int(len(cluster_data[cluster_data["Role"].str.lower() == "student"])),
                "alumni": int(len(cluster_data[cluster_data["Role"].str.lower() == "alumni"])),
                "domains": sorted(set([
                    str(domain).title()
                    for domain in cluster_data["Domain"].dropna().unique()
                    if str(domain).strip()
                ])),
            })
        return summary

    def _build_final_segmented_users(self):
        return [
            {
                "name": row["Name"],
                "role": row["Role"],
                "domain": row.get("Domain", ""),
                "branch": row.get("Branch", ""),
                "cluster": int(row["Cluster"]),
                "clusterName": row["ClusterName"],
                "baseClusterName": row.get("ClusterBaseName", row["ClusterName"]),
                "profileCompletenessScore": self._profile_score(row)["profileCompletenessScore"],
            }
            for _, row in self.data.iterrows()
        ]

    def _build_model_evaluation(self):
        quality = self._cluster_quality_label(self.silhouette_value)
        if self.silhouette_value is None:
            explanation = "Silhouette Score is not available because the dataset is too small or the cluster split cannot be evaluated reliably."
        else:
            explanation = (
                "Silhouette Score evaluates how well each profile fits inside its assigned cluster. "
                "Higher values indicate better-separated clusters."
            )

        return {
            "selectedK": int(self.selected_k or 0),
            "bestKBySilhouette": int(self.best_k_by_silhouette) if self.best_k_by_silhouette else None,
            "silhouetteScore": float(self.silhouette_value) if self.silhouette_value is not None else None,
            "clusterQuality": quality,
            "explanation": explanation,
        }

    # -----------------------------
    # Search / matching
    # -----------------------------

    def search_profiles(self, query, role=None, top_k=5):
        if self.vectorizer is None or self.X is None:
            raise ValueError("Search is not available before the model is trained")

        query_vec = self.vectorizer.transform([str(query).lower()])
        similarity_scores = cosine_similarity(query_vec, self.X)[0]
        ranked_indices = similarity_scores.argsort()[::-1]

        results = []
        for idx in ranked_indices:
            if len(results) >= top_k:
                break

            row = self.data.loc[idx]
            if role and row["Role"].lower() != role.lower():
                continue

            results.append({
                "name": row["Name"],
                "email": row.get("Email", ""),
                "role": row["Role"],
                "domain": row.get("Domain", ""),
                "branch": row.get("Branch", ""),
                "company": row.get("Company", ""),
                "reason": f"Search matched by text similarity for query '{query}'.",
                "similarity": round(float(similarity_scores[idx]) * 100, 2),
            })

        return results

    def _find_student_by_name(self, student_name):
        student_name = str(student_name or "").strip().lower()
        if not student_name:
            return pd.DataFrame()

        exact_matches = self.data[
            (self.data["Name"].str.lower() == student_name) &
            (self.data["Role"].str.lower() == "student")
        ]
        if not exact_matches.empty:
            return exact_matches

        partial_matches = self.data[
            (self.data["Name"].str.lower().str.contains(re.escape(student_name))) &
            (self.data["Role"].str.lower() == "student")
        ]
        if not partial_matches.empty:
            return partial_matches

        candidate_names = self.data[
            self.data["Role"].str.lower() == "student"
        ]["Name"].str.lower().tolist()

        close_matches = difflib.get_close_matches(student_name, candidate_names, n=5, cutoff=0.55)
        if close_matches:
            return self.data[
                (self.data["Name"].str.lower().isin(close_matches)) &
                (self.data["Role"].str.lower() == "student")
            ]

        return pd.DataFrame()

    def _suggest_student_names(self, student_name):
        candidate_map = {
            str(name).strip().lower(): name
            for name in self.data[self.data["Role"].str.lower() == "student"]["Name"].tolist()
            if str(name).strip()
        }

        close_matches = difflib.get_close_matches(
            str(student_name).strip().lower(),
            list(candidate_map.keys()),
            n=5,
            cutoff=0.5,
        )

        return [candidate_map.get(name, name.title()) for name in close_matches]

    def recommend_alumni(self, student_name=None, student_id=None, top_k=3, base_url=None):
        if not self.initialized:
            raise ValueError("ML Engine not initialized")

        matched_by = "unknown"

        if student_id:
            student = self.data[self.data["UserID"] == str(student_id)]
            matched_by = "student_id"
        elif student_name:
            student = self._find_student_by_name(student_name)

            if student.empty:
                suggestions = self._suggest_student_names(student_name)
                if suggestions:
                    raise ValueError(f"Student '{student_name}' not found. Did you mean: {', '.join(suggestions)}?")
                raise ValueError(f"Student '{student_name}' not found")

            if len(student) > 1:
                names = student["Name"].tolist()
                raise ValueError(f"Multiple students match '{student_name}'. Try a more exact name. Matches: {', '.join(names)}")

            matched_by = "exact_name"
        else:
            raise ValueError("Student name or student ID is required")

        if student.empty:
            raise ValueError(f"Student '{student_name or student_id}' not found")

        student_index = student.index[0]
        student_row = student.iloc[0]
        student_cluster = student_row["Cluster"]
        student_cluster_name = student_row["ClusterName"]
        student_profile_text = student_row["ProfileText"]

        alumni_all = self.data[
            (self.data["Role"].str.lower() == "alumni") &
            (self.data["MentorshipAvailable"] == True)
        ]

        if alumni_all.empty:
            raise ValueError("No available alumni profiles found")

        # Top 3 fallback logic:
        # First prefer same-cluster alumni, then fill remaining spots from all available alumni.
        same_cluster_indices = alumni_all[alumni_all["Cluster"] == student_cluster].index.tolist()
        all_alumni_indices = alumni_all.index.tolist()
        ordered_candidate_indices = same_cluster_indices + [
            idx for idx in all_alumni_indices if idx not in same_cluster_indices
        ]

        recommendations = []

        for alumni_index in ordered_candidate_indices:
            alumni_row = self.data.loc[alumni_index]
            similarity = cosine_similarity(self.X[student_index], self.X[alumni_index])[0][0]

            match_percentage = round(float(similarity) * 100, 2)
            quality_score = self._mentor_quality_score(alumni_row.get("UserID", ""))
            final_score = round((match_percentage * 0.75) + (quality_score * 0.25), 2)
            matched_keywords = self._matched_keywords(student_profile_text, alumni_row["ProfileText"])
            confidence = self._confidence_label(match_percentage)
            reason = self._generate_reason(student_row, alumni_row, matched_keywords)

            recommendations.append({
                "name": alumni_row["Name"],
                "email": alumni_row.get("Email", ""),
                "domain": alumni_row.get("Domain", ""),
                "jobRole": alumni_row.get("JobRole", ""),
                "branch": alumni_row.get("Branch", ""),
                "company": alumni_row.get("Company", ""),
                "linkedinUrl": alumni_row.get("LinkedinUrl", ""),
                "matchPercentage": match_percentage,
                "confidenceLevel": confidence,
                "matchedKeywords": matched_keywords,
                "reason": reason,
                "clusterName": alumni_row.get("ClusterName", ""),
                "mentorQualityScore": quality_score,
                "finalScore": final_score,
            })

        sorted_recommendations = sorted(
            recommendations,
            key=lambda x: (x["finalScore"], x["matchPercentage"]),
            reverse=True
        )

        # Presentation-quality filtering:
        # Hide very low-match alumni so the UI does not show weak or unrelated
        # recommendations such as a cybersecurity mentor for a data-science student.
        # If no one crosses the threshold, keep the best available mentor so the
        # page never becomes empty.
        min_visible_match = 10.0
        recommendations_sorted = [
            rec for rec in sorted_recommendations
            if float(rec.get("matchPercentage", 0) or 0) >= min_visible_match
        ][: int(top_k or 3)]

        if not recommendations_sorted and sorted_recommendations:
            recommendations_sorted = sorted_recommendations[:1]

        skill_gap_analysis = self._build_skill_gap_analysis(student_row)
        learning_recommendations = self._build_learning_recommendations(student_row)
        student_peers = self._build_student_peers(student_index, top_k=3)
        career_path = self._career_path_for_domain(student_row.get("Domain", ""), student_cluster_name)
        profile_score = self._profile_score(student_row)
        ai_generated_insights = self._build_ai_generated_insights(
            student_row,
            recommendations_sorted,
            skill_gap_analysis,
            learning_recommendations,
            career_path,
        )

        recommendations_with_ai_reasons = self._add_ai_reasons_to_recommendations(
            student_row,
            recommendations_sorted,
        )

        return {
            "studentName": student_row.get("Name", student_name or ""),
            "studentId": student_row.get("UserID", student_id or ""),
            "matchedBy": matched_by,
            "studentEmail": student_row.get("Email", ""),
            "studentDomain": student_row.get("Domain", ""),
            "assignedCluster": student_cluster_name,
            "totalProfilesUsed": int(len(self.data)),
            "totalStudents": int(len(self.data[self.data["Role"].str.lower() == "student"])),
            "totalAlumni": int(len(self.data[self.data["Role"].str.lower() == "alumni"])),
            "optimalK": int(self.kmeans.n_clusters) if self.kmeans else 0,
            "modelEvaluation": self._build_model_evaluation(),
            "profileScore": profile_score,
            "domainSummary": self._build_domain_summary(),
            "finalSegmentedUsers": self._build_final_segmented_users(),
            "clusterSummary": self._build_cluster_summary(),
            "graphs": self._build_graph_urls(base_url=base_url),
            "recommendations": recommendations_with_ai_reasons,
            "skillGapAnalysis": skill_gap_analysis,
            "learningRecommendations": learning_recommendations,
            "careerPathRecommendation": career_path,
            "aiGeneratedInsights": ai_generated_insights,
            "studentPeers": student_peers,
        }


# =====================================================
# GLOBAL ENGINE
# =====================================================

engine = MLRecommendationEngine()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🔄 Initializing ML Engine...")
    if engine.initialize():
        logger.info("✅ ML Engine ready!")
    else:
        logger.error("❌ Failed to initialize ML Engine")

    try:
        yield
    finally:
        if engine.client:
            engine.client.close()
            logger.info("🧹 Closed MongoDB connection")


# =====================================================
# FASTAPI APP
# =====================================================

app = FastAPI(
    title="Alumina ML Service",
    description="Enhanced ML-powered alumni mentor recommendation engine",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


# =====================================================
# ENDPOINTS
# =====================================================

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "ml_engine_initialized": engine.initialized,
        "total_profiles": len(engine.data) if engine.data is not None else 0,
        "selected_k": engine.selected_k,
        "silhouette_score": engine.silhouette_value,
    }


@app.post("/recommendations", response_model=RecommendationResponse)
async def get_recommendations(request: RecommendationRequest, http_request: Request):
    try:
        if not engine.initialized:
            raise HTTPException(status_code=503, detail="ML Engine not initialized")

        result = engine.recommend_alumni(
            student_name=request.student_name,
            student_id=request.student_id,
            top_k=request.top_k,
            base_url=str(http_request.base_url),
        )

        return result

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"❌ Recommendation error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@app.get("/recommendations", response_model=RecommendationResponse)
async def get_recommendations_get(
    http_request: Request,
    student_id: Optional[str] = None,
    student_name: Optional[str] = None,
    top_k: int = 3,
):
    try:
        if not engine.initialized:
            raise HTTPException(status_code=503, detail="ML Engine not initialized")

        if not student_id and not student_name:
            raise HTTPException(status_code=400, detail="Student name or student ID is required")

        result = engine.recommend_alumni(
            student_name=student_name,
            student_id=student_id,
            top_k=top_k,
            base_url=str(http_request.base_url),
        )

        return result

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"❌ Recommendation error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@app.get("/recommendations/suggest")
async def suggest_student_names(student_name: str):
    if not student_name or not student_name.strip():
        raise HTTPException(status_code=400, detail="student_name query parameter is required")

    suggestions = engine._suggest_student_names(student_name)
    return {
        "studentName": student_name.strip(),
        "suggestions": suggestions,
    }


@app.get("/recommendations/{student_name}", response_model=RecommendationResponse)
async def get_recommendations_by_name(
    student_name: str,
    http_request: Request,
    student_id: Optional[str] = None,
    top_k: int = 3,
):
    try:
        if not engine.initialized:
            raise HTTPException(status_code=503, detail="ML Engine not initialized")

        result = engine.recommend_alumni(
            student_name=student_name,
            student_id=student_id,
            top_k=top_k,
            base_url=str(http_request.base_url),
        )

        return result

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"❌ Recommendation error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@app.post("/feedback")
async def submit_feedback(feedback: FeedbackRequest):
    try:
        if not engine.initialized:
            raise HTTPException(status_code=503, detail="ML Engine not initialized")

        saved = engine.submit_mentor_feedback(
            mentor_id=feedback.mentor_id,
            student_id=feedback.student_id,
            rating=feedback.rating,
            comment=feedback.comment,
        )

        return {
            "success": True,
            "mentorId": saved["mentor_id"],
            "rating": saved["rating"],
            "message": "Feedback submitted successfully.",
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"❌ Feedback submission error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@app.get("/learning-path/{student_name}")
async def get_learning_path(student_name: str, student_id: Optional[str] = None):
    try:
        if not engine.initialized:
            raise HTTPException(status_code=503, detail="ML Engine not initialized")

        student = engine.data[engine.data["UserID"] == str(student_id)] if student_id else engine._find_student_by_name(student_name)

        if student.empty:
            raise HTTPException(status_code=404, detail=f"Student '{student_name or student_id}' not found")

        student_row = student.iloc[0]

        return {
            "studentName": student_row["Name"],
            "studentId": student_row["UserID"],
            "skillGapAnalysis": engine._build_skill_gap_analysis(student_row),
            "learningRecommendations": engine._build_learning_recommendations(student_row),
            "careerPathRecommendation": engine._career_path_for_domain(
                student_row.get("Domain", ""),
                student_row.get("ClusterName", ""),
            ),
            "profileScore": engine._profile_score(student_row),
            "peerSuggestions": engine._build_student_peers(student.index[0], top_k=5),
        }

    except Exception as e:
        logger.error(f"❌ Learning path error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/peer-suggestions/{student_name}")
async def peer_suggestions(student_name: str, top_k: int = 5):
    try:
        if not engine.initialized:
            raise HTTPException(status_code=503, detail="ML Engine not initialized")

        student = engine._find_student_by_name(student_name)
        if student.empty:
            raise HTTPException(status_code=404, detail=f"Student '{student_name}' not found")

        suggestions = engine._build_student_peers(student.index[0], top_k=top_k)

        return {
            "studentName": student.iloc[0]["Name"],
            "studentId": student.iloc[0]["UserID"],
            "peerSuggestions": suggestions,
        }

    except Exception as e:
        logger.error(f"❌ Peer suggestions error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/search")
async def search_profiles(query: str, role: Optional[str] = None, top_k: int = 5):
    try:
        if not engine.initialized:
            raise HTTPException(status_code=503, detail="ML Engine not initialized")

        results = engine.search_profiles(query, role=role, top_k=top_k)

        return {
            "query": query,
            "role": role,
            "results": results,
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"❌ Search error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@app.post("/retrain")
async def retrain_model():
    try:
        engine.data = engine.fetch_profiles()

        if engine.data.empty:
            raise HTTPException(status_code=400, detail="No profiles available")

        engine.preprocess_data()
        engine.train_model()
        engine.initialized = True

        return {
            "status": "success",
            "message": "Model retrained",
            "total_profiles": len(engine.data),
            "selected_k": engine.selected_k,
            "silhouette_score": engine.silhouette_value,
        }

    except Exception as e:
        logger.error(f"❌ Retrain error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/stats")
async def get_stats():
    if not engine.initialized:
        raise HTTPException(status_code=503, detail="ML Engine not initialized")

    cluster_counts = engine.data["ClusterName"].value_counts().to_dict()

    return {
        "total_profiles": len(engine.data),
        "students": len(engine.data[engine.data["Role"].str.lower() == "student"]),
        "alumni": len(engine.data[engine.data["Role"].str.lower() == "alumni"]),
        "selected_k": engine.selected_k,
        "best_k_by_silhouette": engine.best_k_by_silhouette,
        "silhouette_score": engine.silhouette_value,
        "cluster_quality": engine._cluster_quality_label(engine.silhouette_value),
        "clusters": cluster_counts,
        "domain_summary": engine._build_domain_summary(),
    }


# =====================================================
# MAIN
# =====================================================

def get_port() -> int:
    try:
        return int(os.getenv("ML_SERVICE_PORT", 8000))
    except ValueError:
        logger.error("Invalid ML_SERVICE_PORT value. Falling back to 8000.")
        return 8000


if __name__ == "__main__":
    port = get_port()
    logger.info(f"🚀 Starting ML Service on port {port}")

    try:
        uvicorn.run(app, host="0.0.0.0", port=port)
    except OSError as err:
        if getattr(err, "errno", None) in (98, 10048):
            logger.error(
                f"❌ Port {port} is already in use. Stop the running ML service or update ML_SERVICE_PORT."
            )
        else:
            logger.error(f"❌ ML Service failed to start: {err}")
        raise
