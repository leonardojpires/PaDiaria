# Project working agreement

These instructions preserve the project owner's working preferences for future sessions and apply throughout this repository.

## Incremental development

- Develop this project gradually through the assistant interface.
- Do not skip important steps in discovery, planning, implementation, validation, or documentation.
- Keep each task scoped to the agreed stage. Do not begin later stages or unrelated features without user direction.
- Keep all application and business-rule code inside `apps/api`, never in the root `/database` directory. The MySQL user repository implementation is authorized; authentication application workflows remain a separate step.
- Backend bootstrapping, MySQL connection configuration, and an initial schema based on the supplied ER model are authorized. Keep them minimal. Roles are customer, staff, and admin; flavour is required and frosting is optional. Business logic, domain modules, migrations, and seeds require their own implementation step.
- Keep chat updates direct and concise; record necessary implementation details in the work log.
- The user domain and JWT infrastructure setup (configuration, signing, verification) are authorized. Authentication/authorization application workflows and routes remain separate later steps.
- Do not run Prettier or apply automated Prettier formatting. Keep code formatting readable and consistent by hand.
- Store JWTs in HttpOnly cookies. Do not expose them to frontend JavaScript or store them in localStorage/sessionStorage. Cookie helpers are authorized; application authentication flows remain a later step.
- Use plain TypeScript checks for configuration validation. Do not introduce Zod; the owner requested its removal to keep the code familiar and simple.
- Follow established best practices appropriate to the requested task and the project's chosen technologies. Explain consequential decisions and tradeoffs.

## Simplicity and maintainability

- Use the simplest clear implementation that meets the current requirements. Do not overcomplicate the code.
- Preserve scalability and maintainability through clear responsibilities, readable names, and the agreed layer boundaries.
- Add abstractions, dependencies, and lifecycle machinery only when a concrete requirement justifies them. Avoid speculative features and premature optimization.
- Simplicity must not remove necessary validation, error handling, or correctness safeguards.

## Chatbot and order creation

- Use Groq as the chatbot provider for understanding user messages and guiding the conversation. Groq does not create, persist, or authorize orders.
- The chatbot may gather order details and present a confirmation request to the user. Do not treat model output or a user confirmation as payment success.
- Use Stripe as the payment gateway. Persist/create an order only after the backend has verified successful payment through Stripe's trusted payment result (such as a verified webhook), not merely after the browser reports success.
- Keep the order details confirmed by the user tied to the payment flow so the backend creates the intended order only after payment succeeds. Do not invent additional order/payment workflow rules until they are specified.

## Language

- The owner writes prompts in English; keep project discussions in English.
- Portuguese is the project's main language. All user-facing UI content must be in Portuguese, including navigation, headings, buttons, labels, placeholders, validation errors, notifications, empty states, and accessibility text.
- Apply this rule to new UI content and when reviewing or modifying existing UI content.

## Human supervision

- Treat the project owner as the developer supervising the work and making consequential project decisions.
- Before substantive work, explain the intended scope, approach, assumptions, and expected outcome.
- Ask for missing requirements or decisions that materially affect scope or architecture. Proceed with routine, reversible work within the authorized scope.
- Keep changes reviewable and explain what changed, why, and how it was validated.
- Report limitations, failed checks, unresolved questions, and proposed next steps honestly.

## Documentation

- Document each meaningful step in detail sufficient for the owner to understand, review, and learn from the work.
- Maintain a durable project work log in `docs/WORK_LOG.md`, recording the task, relevant decisions, changes, validation, and outstanding items.
- Keep technical documentation aligned with the implementation as the project evolves.
- Summarize completed work and validation at the end of each task. Distinguish completed work from proposed follow-up work.
