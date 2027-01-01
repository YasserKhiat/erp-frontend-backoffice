# Restaurant ERP — Staff Back Office

A React/TypeScript operations dashboard for restaurant administrators, managers and employees. The UI covers core service operations, supply chain, personnel, finance and configuration, with role-aware navigation.

**Stack:** React · TypeScript · Vite · Zustand · React Router · Recharts · React Hook Form · Zod

## Architecture

```mermaid
flowchart LR
    S[Staff member] --> R[Role-aware router]
    R --> F[Feature pages]
    F --> K[Reusable data, KPI and feedback components]
    F --> A[API client and auth state]
    A --> B[Restaurant ERP REST API]
```

| Component | Repository | Role |
| --- | --- | --- |
| API | [erp-backend](https://github.com/YasserKhiat/erp-backend) | Business rules, persistence and authentication |
| Customer portal | [erp-front-end-client](https://github.com/YasserKhiat/erp-front-end-client) | Customer ordering and reservations |
| Staff dashboard | [erp-frontend-backoffice](https://github.com/YasserKhiat/erp-frontend-backoffice) | Restaurant operations and management |
| Alternate staff UI | [erp-front-end](https://github.com/YasserKhiat/erp-front-end) | Separate back-office implementation |

## Operational features

| Area | Functionality |
| --- | --- |
| Restaurant | Menu, orders, reservations, tables |
| Supply chain | Inventory, suppliers and purchase orders |
| Staff | Employees, attendance and payroll |
| Finance | Payments, finance and management views |
| Access | Role guards, login and unauthorized states |

Explore [feature modules](src/features), [shared components](src/components), and the [router](src/app/Router.tsx). Frontend role guards are for UX; authorization must also be enforced by the backend.

## Run locally

Start the [ERP backend](https://github.com/YasserKhiat/erp-backend) first. Use a Node release compatible with the installed Vite version (check the package manifest).

```bash
git clone https://github.com/YasserKhiat/erp-frontend-backoffice.git
cd erp-frontend-backoffice
npm ci
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL=http://localhost:3000` or the URL of your own backend. Open the Vite URL shown in the terminal.

## Quality checks

```bash
npm run lint
npm run build
```

This is a development project. No automated UI test suite is configured, and the repository contains a historical build error report. A fresh successful build and role-based integration checks are prerequisites for a portfolio release.

## Next steps

- Verify every role and API workflow with a disposable backend.
- Add CI and component/end-to-end tests.
- Capture real screenshots once the build is verified.
