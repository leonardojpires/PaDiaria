# Cake assistant

Current confirmation flow: the Ready button opens an order review dialog and sends `POST /api/orders`. The backend uses the signed-in user's completed draft and current catalog prices to create an unpaid pending order. The customer sees its number and waits for bakery acceptance. Staff acceptance shows an email/payment-link placeholder in the dashboard; email and payment are not implemented in this stage. Earlier references below to confirmation creating no order describe the previous flow and are superseded by this paragraph.

The signed-in customer page is `/assistente`. Links are available in navigation, the account page and the signed-in landing-page calls to action. It uses the existing React application and HttpOnly authentication cookie. All interface content is Portuguese.

## Local setup

1. Configure MySQL and JWT settings as described in the project setup. The user and catalog repositories must be operational; see `DATABASE.md` for the schema and catalog-unit migration.
2. Apply the stock-unit and catalog-pricing migrations in `DATABASE.md`, then set `GROQ_API_KEY` and `GROQ_MODEL` in `apps/api/.env`. Choose a model supporting JSON object mode. These values remain on the API server; do not use a `VITE_` environment variable for the key.
3. Run `npm run dev`, sign in, and select **Criar o meu bolo**. Staff/admin can use the assistant too and manage catalog items through the existing dashboard.

Missing Groq configuration does not stop unrelated application routes. Sending a chat message returns a Portuguese unavailable response until configuration is supplied. The SDK uses a 20-second timeout without automatic retries. API keys and provider/database errors are not returned to the browser.

## HTTP contract

Both routes require the existing authentication cookie and return `Cache-Control: no-store`:

- `GET /api/chat`: returns the current draft and pending question, or the welcome reply when no configuration exists. It does not call Groq.
- `POST /api/chat/messages`: accepts only `message` and optional `selection`. A selection may be a number, numeric array, or text. The UI sends numeric arrays for checkboxes and text for weight and format. `message` may be omitted for a selection.

Example inputs:

```json
{ "message": "Quero começar a configurar um bolo." }
```

```json
{ "message": "", "selection": [1] }
```

```json
{ "message": "", "selection": "1,5" }
```

The authenticated user ID comes from middleware. Client-supplied user IDs, drafts, histories and other fields are rejected. The application creates a single ChatService instance shared by its requests. Expected input errors return 400; provider/database failures return a generic 503. Authentication is handled by the existing 401/403 middleware.

## UI behavior

- Answering displays plain text. The composer remains available while configuring a cake.
- Questioning shows one specification at a time: catalog checkboxes (one flavour, one or more fillings, optional single frosting), followed by weight in kg and format as text inputs. Payment method is chosen later in the payment area, not in chat.
- Ready shows the accumulated choices and offers confirmation. Confirmation stays in Ready; it does not create an order or initiate payment.
- The summary resolves catalog IDs and their add-on prices using the authenticated catalog API. It shows an estimate calculated as weight in kg × current base price per kg + selected flavour, filling and optional frosting prices, rounded to cents. The payment modal repeats this estimate.
- The displayed estimate is informational and is not locked to the draft; the backend must recalculate from current database prices before any future payment creation.
- After an informational answer, the UI reads the current conversation to restore any pending question. Refreshing or navigating away also restores the server draft. The displayed message transcript is local component state and is not restored after a reload.
- Cancel clears the server draft. Invalid answers leave it unchanged. Loading states disable controls; failed submissions preserve the entered values and provide a reload action. A response followed by a failed draft refresh is reported separately so the user need not resend a successful message.

The API keeps drafts only in process memory. Restarting it clears drafts; separate API processes do not share them. Drafts are not payment records or persisted orders. Editing individual completed fields remains outside this step; cancel and configure again. Existing catalog existence checks remain in place; stock deduction and payment/order creation are not part of this workflow.

## Verification

Automated checks cover the service, Groq adapter with mocked transport, and real Express HTTP requests with test authentication/catalog dependencies. They verify cookie requirements, input validation, draft continuity, question interruptions, cancellation, user isolation and safe provider errors. No live Groq or database write is required by these tests.

Manual browser checks remaining: sign in, complete all five specifications, ask a question halfway through, skip frosting, confirm, cancel, refresh mid-conversation, and inspect mobile layout/keyboard interaction. A live walkthrough requires configured Groq and MySQL. The current work verified production builds and local HTTP serving, but did not inspect browser rendering.

## Catalog answers

Before interpreting a chat message, the API reads all three catalog lists. Groq receives Portuguese field labels and selected item names, rather than internal draft keys or IDs. It is instructed to classify catalog/availability questions separately and to avoid unsupported bakery facts. For a catalog question, the adapter ignores generated prose and constructs an authoritative list from those database results, explicitly explaining that unlisted items are not in the catalog. Empty categories are reported as such. This describes catalog membership, not guaranteed stock or fulfilment.

Catalog question classification still depends on Groq. Tests verify the supplied context and deterministic response generation with a mocked provider; live model classification is not guaranteed by those tests. General questions remain generated, grounded by the same catalog and instructions. Raw internal field names in generated text are replaced with Portuguese terms as a fallback. A catalog read failure stops interpretation instead of allowing an answer without catalog context.
