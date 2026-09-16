# React + Vite
# SkillTrack – Placement Command Center

SkillTrack is a React-based placement application tracking dashboard designed to help students manage and monitor their job applications from a single interface.

## Features

- Track job applications
- Application pipeline
- Application statistics
- Add new applications
- Edit existing applications
- Delete applications
- Search applications by company or role
- Filter applications by status
- Dynamic interview and offer statistics
- Persistent data using localStorage
- Global state management using Redux Toolkit
- Responsive dashboard UI

## Application Pipeline

SkillTrack currently tracks applications through four stages:

- Applied
- OA
- Interview
- Selected

Dashboard statistics automatically update based on application status.

## Tech Stack

- React
- JavaScript
- Redux Toolkit
- React Redux
- HTML
- CSS
- Vite
- localStorage

## Project Structure

```text
src/
├── components/
│   ├── ApplicationCard.jsx
│   ├── PipelineCard.jsx
│   └── StatCard.jsx
│
├── redux/
│   ├── applicationSlice.js
│   └── store.js
│
├── App.jsx
├── index.css
└── main.jsx

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
