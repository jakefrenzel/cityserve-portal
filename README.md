# CityServe Device Portal

A web portal for tracking **NIST SP 800-88** data sanitization of donated and retired devices, built on AWS for nonprofit IT asset disposition.

Workers log incoming devices and follow a step-by-step wipe checklist. Supervisors monitor compliance across the whole team and issue PDF certificates of sanitization for audits.

## Features

- **Device intake.** Register devices one at a time or in batches. A built-in lookup of common phones, tablets and laptops fills in the device type, storage type and recommended NIST method (Clear, Purge or Destroy).
- **Guided sanitization.** Each device gets a checklist that matches its wipe method (USB boot, wiping station or factory reset).
- **Automatic wipe reporting.** A shell hook for [ShredOS](https://github.com/PartialVolume/shredos.x86_64)/nwipe posts wipe results straight to the API, so no one has to enter them by hand.
- **Supervisor dashboard.** Sort, filter and export every device record to CSV, and confirm physical destruction.
- **Compliance certificates.** Generates a branded PDF certificate for each sanitized device and stores it in S3.
- **Role-based access.** Sign-in uses Amazon Cognito. Members of the `supervisors` group also get the dashboard.

## Tech stack

| Layer    | Technology                                      |
| -------- | ----------------------------------------------- |
| Frontend | React 19, React Router, `react-oidc-context`    |
| Auth     | Amazon Cognito (OIDC)                           |
| API      | Amazon API Gateway + AWS Lambda (Python)        |
| Data     | Amazon DynamoDB (device records), Amazon S3 (certificates) |
| PDFs     | ReportLab                                       |
| Hosting  | AWS Amplify                                     |

## Project structure

```
src/
  App.js                        Worker portal, supervisor dashboard, device lookup
  index.js                      Cognito / OIDC configuration
scripts/
  generate_cert_lambda.py       Lambda: builds an HTML compliance certificate and uploads it to S3
  generate_cert_pdf_lambda.py   Lambda: builds the PDF version of the certificate with ReportLab
  nwipe-report.sh               ShredOS hook that reports wipe results to the API
amplify/                        Amplify hosting configuration
```

## Running locally

Requires Node.js 18 or later.

```bash
npm install
npm start
```

The app runs at http://localhost:3000. To point it at your own AWS resources, update:

- the Cognito `authority`, `client_id` and `redirect_uri` in `src/index.js` (set `redirect_uri` to `http://localhost:3000` to sign in locally)
- `API_URL` in `src/App.js`

## Reporting wipes from ShredOS

Copy `scripts/nwipe-report.sh` onto the ShredOS USB, then set the device ID and API key before starting a wipe:

```bash
export CITYSERVE_DEVICE_ID=<device-id>
export CITYSERVE_API_KEY=<api-key>
```

When nwipe finishes, the script reads its log and marks the device record as passed or failed.
