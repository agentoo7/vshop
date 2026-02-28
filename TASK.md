# MiniShop Build Task

Build a full-stack MiniShop web app for selling Yến Sào accessories (paper boxes, plastic boxes, tape, paper bags, etc.).

## Tech Stack
- Backend: Python FastAPI + SQLModel (ORM) + SQLite database
- Frontend: Next.js 14 (App Router) + shadcn/ui + TailwindCSS + recharts
- Auth: Simple JWT (admin only, single user, credentials: admin / admin123)

## Project Structure
- `backend/` — FastAPI app
- `frontend/` — Next.js app

---

## Backend

### Models (SQLModel)
1. **Category** - id, name, description
2. **Product** - id, name, sku, category_id, cost_price, sale_price, stock_quantity, unit (cái/hộp/cuộn/túi), image_url, description, is_active, created_at
3. **Order** - id, order_number, customer_name, customer_phone, customer_address, status (pending/confirmed/shipped/delivered/cancelled), notes, total_amount, created_at, updated_at
4. **OrderItem** - id, order_id, product_id, quantity, unit_price, cost_price, subtotal
5. **InventoryLog** - id, product_id, type (in/out/adjustment), quantity, note, reference_id, created_at

### API Endpoints
- POST /auth/login → returns JWT token
- GET/POST /products (with pagination, search, filter by category)
- GET/PUT/DELETE /products/{id}
- GET/POST /categories, GET/PUT/DELETE /categories/{id}
- GET/POST /orders (creating order auto-decrements stock, cancelling restores stock)
- GET/PUT /orders/{id}
- GET /inventory/logs
- POST /inventory/adjust (manual stock adjustment)
- GET /reports/monthly?year=YYYY → monthly revenue, cost, profit, order count
- GET /reports/dashboard → today stats, this month stats, total products, low stock alerts

### Seed Data
Seed 8 sample Yến Sào accessory products across 3-4 categories with realistic Vietnamese prices.

### Files needed
- backend/requirements.txt
- backend/.env (SECRET_KEY=supersecret, ADMIN_USERNAME=admin, ADMIN_PASSWORD=admin123)
- backend/main.py (entry point with all models, routes, CORS enabled for localhost:3000)
- backend/README.md

---

## Frontend (Next.js 14 App Router)

### Pages
1. /login — Login page with logo and form
2. /dashboard — Stats cards (today revenue, this month revenue, orders, low stock count) + recent orders table + monthly bar chart (recharts)
3. /products — List with search, category filter, add/edit/delete buttons, stock badge (red if <10)
4. /products/new — Create product form
5. /products/[id]/edit — Edit product form
6. /orders — Order list, filter by status, search by customer name/phone
7. /orders/new — Create order: search & add products, auto-calculate total
8. /orders/[id] — Order detail + status update dropdown
9. /inventory — Stock table + adjustment modal + history log tab
10. /reports — Monthly P&L bar chart + summary table

### UI Details
- All labels in Vietnamese
- Currency: format as Vietnamese VND (e.g., 150.000đ)
- Status badges: pending=yellow, confirmed=blue, shipped=purple, delivered=green, cancelled=red
- Low stock: stock < 10 → red badge
- Responsive (mobile + desktop)
- Dark/light mode toggle in header
- Sidebar navigation (collapsible on mobile)

### Frontend Config
- API base URL: NEXT_PUBLIC_API_URL=http://localhost:8000
- JWT in localStorage, redirect to /login if missing/expired

### Setup steps
1. Run: npx create-next-app@latest frontend --typescript --tailwind --app --no-git --yes
2. cd frontend && npx shadcn@latest init --yes
3. Install: npm install recharts axios date-fns
4. Build all pages

---

## Root README.md
Update with setup instructions in Vietnamese.

---

## When Done
Run: openclaw system event --text "Done: MiniShop app built successfully at /root/projects/minishop" --mode now
