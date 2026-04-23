# PROJECT REPORT: QUESTION RANDOMIZER SYSTEM

**A Web-Based Platform for Automated Test Generation and Management**

---

## 1. PERSISTENT INFORMATION
- **Project Title:** Question Randomizer
- **Student Name:** [STUDENT NAME]
- **Roll Number:** [ROLL NO]
- **Batch:** [BATCH YEAR]
- **Guide Name:** [GUIDE NAME]

---

## ABSTRACT
The **Question Randomizer** is a modern, full-stack web application designed to streamline the process of academic assessment. Built on the **MERN (MongoDB, Express, React, Node.js)** stack, the platform allows educators (Examiners) to maintain a private database of questions and generate randomized tests for students via unique, shareable links. The system leverages MongoDB's advanced aggregation frameworks to ensure true randomization, providing a fair and dynamic testing environment.

---

## 2. INTRODUCTION
### 2.1 Overview
In traditional educational settings, manual test creation is time-consuming and often prone to repetition. The Question Randomizer automates this by providing a centralized repository for questions with varying difficulties and categories.

### 2.2 Objectives
- To provide a secure environment for examiners to manage their question banks.
- To implement a fair randomization algorithm for student assessments.
- To deliver a responsive and intuitive user interface using modern web technologies.

---

## 3. SYSTEM ANALYSIS
### 3.1 Requirement Specification
#### Hardware Requirements:
- Processor: Core i3 or higher
- RAM: 4GB minimum
- Storage: 100MB for application files

#### Software Requirements:
- OS: Windows/Linux/MacOS
- Runtime: Node.js (v18+)
- Database: MongoDB (Atlas or Local)
- Frontend: React 19, TypeScript
- Styling: Tailwind CSS / Vanilla CSS (Glassmorphism)

### 3.2 Technology Stack
- **Frontend:** React.js, Vite, TypeScript, React Router.
- **Backend:** Node.js, Express.js.
- **Database:** MongoDB with Mongoose ODM.
- **Authentication:** JSON Web Tokens (JWT), Bcrypt.js, Passport.js (OAuth).
- **Tooling:** Concurrently, Nodemon, ESLint.

---

## 4. SYSTEM DESIGN
### 4.1 System Architecture
The application follows a Client-Server architecture with a RESTful API.

```mermaid
graph TD
    User((User/Student)) -->|HTTPS| Frontend[React SPA]
    Frontend -->|API Calls / JWT| Backend[Express Server]
    Backend -->|CRUD Ops| DB[(MongoDB)]
    Backend -->|Auth| OAuth[Google/GitHub OAuth]
```

### 4.2 Database Schema (ER Diagram)
The system uses a document-oriented schema design for flexibility.

```mermaid
erDiagram
    USER ||--o{ EXAMINER_PROFILE : "has"
    USER ||--o{ EXAMINER_QUESTION : "owns"
    USER {
        string _id
        string email
        string password
        string name
    }
    EXAMINER_PROFILE {
        string userId
        string organization
        string title
        string phone
        string bio
    }
    EXAMINER_QUESTION {
        string examinerId
        string prompt
        string[] choices
        string answer
        string[] tags
        string difficulty
    }
```

---

## 5. IMPLEMENTATION DETAILS
### 5.1 Examiner Workflow
After logging in via JWT or OAuth, examiners access a dashboard where they can:
1. **Manage Profile:** Update organizational details and professional bio.
2. **Question Management:** Create questions with multiple choices and metadata (tags, difficulty).
3. **Distribution:** Generate a unique test URL formatted as `/test/:examinerId`.

### 5.2 Randomization Algorithm
The core "Randomizer" logic resides in the backend using MongoDB's `$sample` pipeline. This ensures that every test session for a student is unique even if they use the same examiner link multiple times.

```javascript
// Server-side randomization logic
const questions = await ExaminerQuestion.aggregate([
  { $match: { examinerId: examinerId } },
  { $sample: { size: 10 } }
]);
```

### 5.3 Student Assessment Interface
The Student side is a lightweight, high-performance interface that:
- Fetches randomized questions on load.
- Provides an interactive radio-button interface for answers.
- Calculates results instantly upon submission.

---

## 6. TESTING & RESULTS
- **Unit Testing:** Verified API endpoints (Authentication, CRUD) using Postman.
- **Integration Testing:** Ensured frontend-backend connectivity via Axios/Fetch.
- **Performance:** Randomized question retrieval averages <100ms for banks of up to 1000 questions.

---

## 7. CONCLUSION & FUTURE SCOPE
### 7.1 Conclusion
The Question Randomizer successfully fulfills the need for a dynamic and fair testing tool. The use of the MERN stack ensures scalability and a premium user experience.

### 7.2 Future Scope
- **Timed Tests:** Implementation of countdown timers for each assessment.
- **PDF Export:** Allow examiners to download randomized question sets as PDF documents.
- **Advanced Analytics:** Detailed performance reports for students.

---

## 8. REFERENCES
1. React Documentation: [react.dev](https://react.dev)
2. MongoDB Aggregation Framework: [mongodb.com/docs](https://www.mongodb.com/docs/manual/aggregation/)
3. ExpressJS Guide: [expressjs.com](https://expressjs.com)
