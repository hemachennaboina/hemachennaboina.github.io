# Personal systems

Three browser applications for reviewing card spending, practicing engineering interviews and tracking healthcare costs. Start with the sample data. No account, API key or database server is required.

| Workspace | Built with | First thing to try |
| --- | --- | --- |
| [FinSphere](finsphere/ABOUT.md) | React, PDF.js | Select Groceries and compare the merchants across cards. |
| [InterviewOS](interviewos/ABOUT.md) | React, browser LanguageModel API | Answer the last-seat booking question, review it and try a follow-up. |
| [Carefolio](carefolio/ABOUT.md) | Angular, signals, reactive forms | Open the eye exam and compare the original estimate with the processed claim. |

## Run locally

Use a current Node 22 release with npm. From the repository root run

```sh
npm install
npm test
npm run build
npm start
```

Open [the project collection](http://127.0.0.1:4173/). Use a recent desktop browser. The server listens only on loopback. To build self-contained HTML files use `npm run build -- --portable`. The generated files appear in dist. Browser storage and worker support for local file URLs vary. Use localhost for reliable PDF and storage features.

## Publish

The included GitHub Actions workflow tests and builds the collection on pushes to main. It deploys the dist directory when GitHub Pages is configured to use GitHub Actions. Use a dedicated origin for sensitive applications. Projects under the same origin can access the same browser storage. Only sample data belongs in source control.

## Data boundaries

FinSphere and Carefolio each open a separate encrypted vault. A passphrase derives an AES-GCM key through PBKDF2 with SHA-256. Saving writes an encrypted snapshot to local browser storage. No cloud sync or passphrase recovery is provided. Lock after use. Download an encrypted backup before changing browsers or clearing site data. Restore by selecting the matching backup and entering the original passphrase in a browser profile without an existing vault. Backups cannot merge records. Storage is limited by browser quotas.

InterviewOS saves up to 50 rounds in browser storage without encryption. Clear the log on shared computers. No server receives the answers from the application.

These are portfolio prototypes. Use synthetic or redacted examples. There has been no independent security, clinical, insurance or compliance review. Do not use these as the sole copy of financial or medical records.

## Engineering notes

The build bundles each application independently with esbuild. The React projects share no runtime state. The Angular app uses a standalone component and a local template. The two data trackers share the encryption module. Automated tests exercise financial calculations, statement parsing, vault safety, calendar privacy and interview review logic. Browser model availability and issuer-specific PDF layouts need separate verification.
