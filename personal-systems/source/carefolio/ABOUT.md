# Carefolio

Carefolio is a personal health record and cost tracker. Each profile has its own visits, allergies and appointments. Capture provider details, diagnoses, medication changes, test results, notes and a PDF of up to 1 MB per visit, subject to browser storage limits.

Add future visits as Scheduled. Export a 30-minute calendar reminder in local time with a generic title. After the visit, update the status to Visited, Claim pending or Processed. Scheduling is a personal reminder and sends nothing to a clinic.

## Comparing costs

The example estimator caps the copay at the expected allowed amount, applies the remaining deductible to the rest, then charges coinsurance on the remainder. With $200 allowed, a $20 copay, $50 remaining deductible and 20% coinsurance, the estimate is $96. Rules can differ by plan, covered service, network, benefit caps and accumulated spending. The estimate is a scenario based only on the entered values.

Keep the original estimate intact. Enter billed charges, the plan payment, patient responsibility from the insurer's explanation of benefits and what you already paid. When Processed is selected, responsibility replaces the estimate in the balance. A $60 responsibility and $10 payment leave $50 outstanding. Visit-level credits are shown separately and never applied to other visits.

The Angular interface uses signals, computed views, reactive forms and OnPush change detection. It is a personal record prototype with manual entry. There is no hospital EHR connection, automatic claims feed, provider booking or clinical decision support.
