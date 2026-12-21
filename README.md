# EngineerMate

This is an all-in-one web application designed for electrical and maintenance engineers, built with Next.js and Firebase in Firebase Studio.

See [project.scheme](./project.scheme) for the page, function, API and data flow diagrams. Open it in a Markdown preview with Mermaid enabled.

## Features

### Standard Features (Free)

*   **Engineering Calculators:** A core suite of tools for common calculations like Ohm's Law, cable sizing, and motor current.
*   **Maintenance Utilities:** Essential tools for maintenance tasks such as belt & pulley speed and motor RPM.
*   **Reference Library:** An offline-ready knowledge base with essential engineering data, schematics, and safety procedures.
*   **Community Forum:** A place for engineers to connect, ask questions, and share knowledge.

### Mate+ Premium Features

Upgrade to Mate+ to unlock advanced diagnostics and AI-powered tools:

*   **AI Part Recognizer:** Upload a photo of a component to identify it using AI.
*   **AI Predictive Failure Analysis:** Leverage AI to analyze runtime data and predict potential equipment failures.
*   **Advanced Calculators:** Access professional-grade tools for Vibration Analysis, Shaft Alignment, Power Factor Correction, and more.
*   **Part Barcode Scanner:** Instantly get manufacturer and material info by scanning a part's barcode.

## Tech Stack

*   **Framework:** Next.js (App Router)
*   **UI:** React, TypeScript, Tailwind CSS, ShadCN UI
*   **Backend & Database:** Firebase (Authentication, Firestore)
*   **Generative AI:** Genkit
*   **Payments:** PayPal

## Getting Started

Use Node 22.13 or newer. See [deployment and migration notes](docs/rollout.md) before publishing Firestore rules or accepting payments.

The [workbench](http://localhost:9002/workbench) runs locally and includes saved comparisons. Use Ctrl+K or Cmd+K to search calculators. [Operations](http://localhost:9002/operations) requires Firebase authentication and stores work orders, parts and measurements per user.

To get started, run the development server:

```bash
npm run dev
```

Then open [http://localhost:9002](http://localhost:9002) in your browser to see the application.
