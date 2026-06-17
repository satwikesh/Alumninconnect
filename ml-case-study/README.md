# AlumniConnect ML Case Study

## Overview

This ML case study is part of the AlumniConnect platform and provides an intelligent mentor recommendation engine.

It uses:
- MongoDB profile data
- TF-IDF vectorization
- K-Means clustering
- Cosine similarity matching
- Cluster naming with keyword heuristics

The service is implemented as a separate FastAPI microservice in `ml-case-study/ml_service.py`.

## What it does

- Loads student/alumni profiles from MongoDB
- Preprocesses profile text fields into a unified feature vector
- Trains a K-Means clustering model
- Assigns human-readable cluster labels
- Recommends top alumni mentors for a student
- Generates explanation reasons for each match
- Provides health, stats, and retrain endpoints

## Key files

- `ml_case_study/ml_service.py` – FastAPI service and ML engine
- `ml_case_study/ML_SERVICE_SETUP.md` – setup and integration guide
- `ml_case_study/requirements.txt` – Python dependency list

## Running the ML service

1. Install dependencies:
```bash
cd ml-case-study
pip install -r requirements.txt
```

2. Ensure the backend environment is configured in `backend/.env` with `MONGO_URI` and `ML_SERVICE_PORT`.

3. Start the service:
```bash
python ml_service.py
```

4. Verify the health endpoint:
```bash
curl http://localhost:8001/health
```

## API endpoints

- `GET /health` – service health and initialization status
- `POST /recommendations` – generate mentor recommendations
- `POST /retrain` – retrain using fresh MongoDB profile data
- `GET /stats` – cluster and profile statistics

## Current enhancements

The service now supports optional `student_id` lookups in addition to `student_name`, which improves reliability for exact profile matching.

## Future improvements

Recommended next enhancements for the ML case study:
- Add explicit peer recommendations for students with similar skills
- Add graph/image endpoints to expose elbow, PCA, and cluster distribution visuals
- Add CSV/report export support for recommendation results
- Add embedding-based semantic matching (sentence-transformers)
- Use profile completeness/trust score features inside recommendation scoring
- Add fallback logic for missing student name or ambiguous inputs

## Notes

This ML service is designed to be used by the backend via the `/ml` route and can be extended to power the frontend mentor recommendation page.
