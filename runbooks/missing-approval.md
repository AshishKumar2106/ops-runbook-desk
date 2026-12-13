# Transaction awaits approval
## Verify the transaction state
Symptoms: stuck pending approval, unavailable approve action, approver has no task, submitted transaction blocked.
Expected evidence: transaction reference, requester, timestamp, site and workflow step.
## Trace the assigned queue
Review the transaction status and its workflow history in the authorised ERP screen.
Check the approver queue, business site scope, and whether the current approver is covering that period.
Do not approve on behalf of a named approver. Route the reference to the configured workflow owner.
## Close with the workflow owner
Record current step, last transition time and intended approver role.
Ask the workflow owner to confirm the routing change or supply a reason to return the document.
