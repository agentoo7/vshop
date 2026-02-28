from fastapi import FastAPI, Depends, HTTPException, status, Query, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlmodel import Field, SQLModel, create_engine, Session, select, Relationship
from typing import Optional, List
from datetime import datetime, timedelta, date
from jose import JWTError, jwt
from passlib.context import CryptContext
import os, uuid, shutil
from dotenv import load_dotenv

load_dotenv()

# ─── Config ───────────────────────────────────────────────────────────────────
SECRET_KEY = os.getenv("SECRET_KEY", "supersecretkey123")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 1 day
ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123")
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./minishop.db")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# ─── DB ───────────────────────────────────────────────────────────────────────
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

def get_session():
    with Session(engine) as session:
        yield session

# ─── Models ───────────────────────────────────────────────────────────────────
class Category(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    description: Optional[str] = None
    products: List["Product"] = Relationship(back_populates="category")

class Product(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    sku: Optional[str] = Field(default=None, index=True)
    category_id: Optional[int] = Field(default=None, foreign_key="category.id")
    cost_price: float = 0.0
    sale_price: float = 0.0
    stock_quantity: int = 0
    unit: str = "cái"
    image_url: Optional[str] = None
    description: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    category: Optional[Category] = Relationship(back_populates="products")
    order_items: List["OrderItem"] = Relationship(back_populates="product")
    inventory_logs: List["InventoryLog"] = Relationship(back_populates="product")

class Order(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    order_number: str = Field(index=True)
    customer_name: str
    customer_phone: Optional[str] = None
    customer_address: Optional[str] = None
    status: str = "pending"  # pending/confirmed/shipped/delivered/cancelled
    notes: Optional[str] = None
    subtotal_amount: float = 0.0  # items only
    extra_amount: float = 0.0   # tax + fees
    total_amount: float = 0.0   # subtotal + extra
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    items: List["OrderItem"] = Relationship(back_populates="order")

class OrderItem(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    order_id: int = Field(foreign_key="order.id")
    product_id: int = Field(foreign_key="product.id")
    quantity: int
    unit_price: float
    cost_price: float
    subtotal: float
    order: Optional[Order] = Relationship(back_populates="items")
    product: Optional[Product] = Relationship(back_populates="order_items")

class InventoryLog(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    product_id: int = Field(foreign_key="product.id")
    type: str  # in / out / adjustment
    quantity: int
    note: Optional[str] = None
    reference_id: Optional[int] = None  # order_id if type=out
    created_at: datetime = Field(default_factory=datetime.utcnow)
    product: Optional[Product] = Relationship(back_populates="inventory_logs")

# ─── Pydantic Schemas ─────────────────────────────────────────────────────────
class CategoryCreate(SQLModel):
    name: str
    description: Optional[str] = None

class ProductCreate(SQLModel):
    name: str
    sku: Optional[str] = None
    category_id: Optional[int] = None
    cost_price: float = 0.0
    sale_price: float = 0.0
    stock_quantity: int = 0
    unit: str = "cái"
    image_url: Optional[str] = None
    description: Optional[str] = None
    is_active: bool = True

class OrderItemCreate(SQLModel):
    product_id: int
    quantity: int
    unit_price: float
    cost_price: float

class OrderCreate(SQLModel):
    customer_name: str
    customer_phone: Optional[str] = None
    customer_address: Optional[str] = None
    notes: Optional[str] = None
    items: List[OrderItemCreate]
    extra_amount: float = 0.0  # tax + other fees

class OrderStatusUpdate(SQLModel):
    status: str

class InventoryAdjust(SQLModel):
    product_id: int
    quantity: int
    note: Optional[str] = None

# ─── Auth ─────────────────────────────────────────────────────────────────────
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if username != ADMIN_USERNAME:
            raise HTTPException(status_code=401, detail="Invalid token")
        return username
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ─── App ──────────────────────────────────────────────────────────────────────
app = FastAPI(title="MiniShop API", version="1.0.0")

STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(f"{STATIC_DIR}/images", exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://melodyai.tino.page", "http://localhost:3001", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    SQLModel.metadata.create_all(engine)
    seed_data()

# ─── Seed ─────────────────────────────────────────────────────────────────────
def seed_data():
    with Session(engine) as session:
        if session.exec(select(Category)).first():
            return
        cats = [
            Category(name="Hộp Giấy", description="Các loại hộp giấy đựng yến sào"),
            Category(name="Hộp Nhựa", description="Hộp nhựa cao cấp"),
            Category(name="Băng & Nhãn", description="Băng kéo, nhãn dán"),
            Category(name="Túi & Bao Bì", description="Túi giấy, túi vải"),
        ]
        for c in cats:
            session.add(c)
        session.commit()
        for c in cats:
            session.refresh(c)

        products = [
            Product(name="Hộp Giấy Cao Cấp 100g", sku="HG-100", category_id=cats[0].id, cost_price=15000, sale_price=25000, stock_quantity=200, unit="hộp", description="Hộp giấy sang trọng, in logo đẹp"),
            Product(name="Hộp Giấy Thường 100g", sku="HG-T100", category_id=cats[0].id, cost_price=8000, sale_price=15000, stock_quantity=500, unit="hộp"),
            Product(name="Hộp Giấy 200g Premium", sku="HG-200P", category_id=cats[0].id, cost_price=22000, sale_price=38000, stock_quantity=150, unit="hộp"),
            Product(name="Hộp Nhựa Trong 100g", sku="HN-T100", category_id=cats[1].id, cost_price=12000, sale_price=20000, stock_quantity=300, unit="hộp"),
            Product(name="Hộp Nhựa Cao Cấp 200g", sku="HN-200", category_id=cats[1].id, cost_price=28000, sale_price=45000, stock_quantity=80, unit="hộp"),
            Product(name="Băng Kéo In Logo", sku="BK-LOGO", category_id=cats[2].id, cost_price=18000, sale_price=30000, stock_quantity=8, unit="cuộn", description="Băng kéo in logo thương hiệu"),
            Product(name="Nhãn Dán Yến Sào", sku="ND-YS", category_id=cats[2].id, cost_price=500, sale_price=1200, stock_quantity=5000, unit="cái"),
            Product(name="Túi Giấy Kraft Cao Cấp", sku="TG-KRAFT", category_id=cats[3].id, cost_price=3500, sale_price=6000, stock_quantity=5, unit="túi"),
        ]
        for p in products:
            session.add(p)
        session.commit()

# ─── Upload Route ─────────────────────────────────────────────────────────────
@app.post("/upload/image")
async def upload_image(file: UploadFile = File(...), _=Depends(get_current_user)):
    # Validate file type
    allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"]
    if file.content_type not in allowed:
        raise HTTPException(400, "Chỉ chấp nhận file ảnh JPG, PNG, WEBP, GIF")
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "jpg"
    filename = f"{uuid.uuid4().hex}.{ext}"
    path = f"{STATIC_DIR}/images/{filename}"
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return {"url": f"/minishop-api/static/images/{filename}"}

# ─── Public Routes (no auth) ──────────────────────────────────────────────────
@app.get("/public/categories")
def public_categories(session: Session = Depends(get_session)):
    return session.exec(select(Category)).all()

@app.get("/public/products")
def public_products(
    skip: int = 0, limit: int = 100,
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    session: Session = Depends(get_session)
):
    query = select(Product).where(Product.is_active == True, Product.stock_quantity > 0)
    if search:
        query = query.where(Product.name.contains(search))
    if category_id:
        query = query.where(Product.category_id == category_id)
    products = session.exec(query.offset(skip).limit(limit)).all()
    result = []
    for p in products:
        d = p.model_dump()
        d["category_name"] = p.category.name if p.category else None
        result.append(d)
    return result

@app.post("/public/orders", status_code=201)
def public_create_order(data: OrderCreate, session: Session = Depends(get_session)):
    subtotal = sum(i.unit_price * i.quantity for i in data.items)
    extra = data.extra_amount
    order = Order(
        order_number=gen_order_number(),
        customer_name=data.customer_name,
        customer_phone=data.customer_phone,
        customer_address=data.customer_address,
        notes=data.notes,
        subtotal_amount=subtotal,
        extra_amount=extra,
        total_amount=subtotal + extra,
        status="pending"
    )
    session.add(order)
    session.commit()
    session.refresh(order)

    for item_data in data.items:
        product = session.get(Product, item_data.product_id)
        if not product:
            raise HTTPException(404, f"Sản phẩm không tồn tại")
        if product.stock_quantity < item_data.quantity:
            raise HTTPException(400, f"Không đủ tồn kho: {product.name}")
        product.stock_quantity -= item_data.quantity
        item = OrderItem(
            order_id=order.id,
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            cost_price=item_data.cost_price,
            subtotal=item_data.unit_price * item_data.quantity
        )
        session.add(item)
        log = InventoryLog(
            product_id=item_data.product_id,
            type="out",
            quantity=item_data.quantity,
            note=f"Đơn hàng {order.order_number} (storefront)",
            reference_id=order.id
        )
        session.add(log)
    session.commit()
    return {"order_number": order.order_number, "total_amount": order.total_amount, "id": order.id}

# ─── Auth Routes ──────────────────────────────────────────────────────────────
@app.post("/auth/login")
def login(form_data: OAuth2PasswordRequestForm = Depends()):
    if form_data.username != ADMIN_USERNAME or form_data.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=400, detail="Sai tên đăng nhập hoặc mật khẩu")
    token = create_access_token({"sub": form_data.username})
    return {"access_token": token, "token_type": "bearer"}

# ─── Category Routes ──────────────────────────────────────────────────────────
@app.get("/categories")
def list_categories(session: Session = Depends(get_session), _=Depends(get_current_user)):
    return session.exec(select(Category)).all()

@app.post("/categories", status_code=201)
def create_category(data: CategoryCreate, session: Session = Depends(get_session), _=Depends(get_current_user)):
    cat = Category(**data.model_dump())
    session.add(cat)
    session.commit()
    session.refresh(cat)
    return cat

@app.put("/categories/{id}")
def update_category(id: int, data: CategoryCreate, session: Session = Depends(get_session), _=Depends(get_current_user)):
    cat = session.get(Category, id)
    if not cat:
        raise HTTPException(404, "Không tìm thấy danh mục")
    for k, v in data.model_dump().items():
        setattr(cat, k, v)
    session.commit()
    session.refresh(cat)
    return cat

@app.delete("/categories/{id}")
def delete_category(id: int, session: Session = Depends(get_session), _=Depends(get_current_user)):
    cat = session.get(Category, id)
    if not cat:
        raise HTTPException(404)
    session.delete(cat)
    session.commit()
    return {"ok": True}

# ─── Product Routes ───────────────────────────────────────────────────────────
@app.get("/products")
def list_products(
    skip: int = 0, limit: int = 50,
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    session: Session = Depends(get_session),
    _=Depends(get_current_user)
):
    query = select(Product)
    if search:
        query = query.where(Product.name.contains(search))
    if category_id:
        query = query.where(Product.category_id == category_id)
    products = session.exec(query.offset(skip).limit(limit)).all()
    result = []
    for p in products:
        d = p.model_dump()
        d["category_name"] = p.category.name if p.category else None
        result.append(d)
    return result

@app.get("/products/{id}")
def get_product(id: int, session: Session = Depends(get_session), _=Depends(get_current_user)):
    p = session.get(Product, id)
    if not p:
        raise HTTPException(404)
    d = p.model_dump()
    d["category_name"] = p.category.name if p.category else None
    return d

@app.post("/products", status_code=201)
def create_product(data: ProductCreate, session: Session = Depends(get_session), _=Depends(get_current_user)):
    p = Product(**data.model_dump())
    session.add(p)
    session.commit()
    session.refresh(p)
    return p

@app.put("/products/{id}")
def update_product(id: int, data: ProductCreate, session: Session = Depends(get_session), _=Depends(get_current_user)):
    p = session.get(Product, id)
    if not p:
        raise HTTPException(404)
    for k, v in data.model_dump().items():
        setattr(p, k, v)
    session.commit()
    session.refresh(p)
    return p

@app.delete("/products/{id}")
def delete_product(id: int, session: Session = Depends(get_session), _=Depends(get_current_user)):
    p = session.get(Product, id)
    if not p:
        raise HTTPException(404)
    session.delete(p)
    session.commit()
    return {"ok": True}

# ─── Order Routes ─────────────────────────────────────────────────────────────
import random, string

def gen_order_number():
    return "ORD-" + "".join(random.choices(string.digits, k=6))

@app.get("/orders")
def list_orders(
    skip: int = 0, limit: int = 50,
    status: Optional[str] = None,
    search: Optional[str] = None,
    session: Session = Depends(get_session),
    _=Depends(get_current_user)
):
    query = select(Order)
    if status:
        query = query.where(Order.status == status)
    if search:
        query = query.where(
            (Order.customer_name.contains(search)) |
            (Order.customer_phone.contains(search)) |
            (Order.order_number.contains(search))
        )
    orders = session.exec(query.order_by(Order.created_at.desc()).offset(skip).limit(limit)).all()
    result = []
    for o in orders:
        d = o.model_dump()
        d["items"] = [i.model_dump() for i in o.items]
        result.append(d)
    return result

@app.get("/orders/{id}")
def get_order(id: int, session: Session = Depends(get_session), _=Depends(get_current_user)):
    o = session.get(Order, id)
    if not o:
        raise HTTPException(404)
    d = o.model_dump()
    items = []
    for item in o.items:
        item_d = item.model_dump()
        item_d["product_name"] = item.product.name if item.product else ""
        item_d["product_sku"] = item.product.sku if item.product else ""
        items.append(item_d)
    d["items"] = items
    return d

@app.post("/orders", status_code=201)
def create_order(data: OrderCreate, session: Session = Depends(get_session), _=Depends(get_current_user)):
    subtotal = sum(i.unit_price * i.quantity for i in data.items)
    extra = data.extra_amount
    order = Order(
        order_number=gen_order_number(),
        customer_name=data.customer_name,
        customer_phone=data.customer_phone,
        customer_address=data.customer_address,
        notes=data.notes,
        subtotal_amount=subtotal,
        extra_amount=extra,
        total_amount=subtotal + extra,
        status="pending"
    )
    session.add(order)
    session.commit()
    session.refresh(order)

    for item_data in data.items:
        product = session.get(Product, item_data.product_id)
        if not product:
            raise HTTPException(404, f"Sản phẩm {item_data.product_id} không tồn tại")
        if product.stock_quantity < item_data.quantity:
            raise HTTPException(400, f"Không đủ tồn kho: {product.name}")
        product.stock_quantity -= item_data.quantity
        item = OrderItem(
            order_id=order.id,
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            cost_price=item_data.cost_price,
            subtotal=item_data.unit_price * item_data.quantity
        )
        session.add(item)
        log = InventoryLog(
            product_id=item_data.product_id,
            type="out",
            quantity=item_data.quantity,
            note=f"Đơn hàng {order.order_number}",
            reference_id=order.id
        )
        session.add(log)

    session.commit()
    # Re-fetch order with items
    final = session.get(Order, order.id)
    d = final.model_dump()
    items = []
    for item in final.items:
        item_d = item.model_dump()
        item_d["product_name"] = item.product.name if item.product else ""
        item_d["product_sku"] = item.product.sku if item.product else ""
        items.append(item_d)
    d["items"] = items
    return d

@app.put("/orders/{id}")
def update_order_status(id: int, data: OrderStatusUpdate, session: Session = Depends(get_session), _=Depends(get_current_user)):
    order = session.get(Order, id)
    if not order:
        raise HTTPException(404)
    old_status = order.status
    order.status = data.status
    order.updated_at = datetime.utcnow()

    # Restore stock if cancelled
    if data.status == "cancelled" and old_status != "cancelled":
        for item in order.items:
            product = session.get(Product, item.product_id)
            if product:
                product.stock_quantity += item.quantity
                log = InventoryLog(
                    product_id=item.product_id,
                    type="in",
                    quantity=item.quantity,
                    note=f"Hoàn kho - huỷ đơn {order.order_number}",
                    reference_id=order.id
                )
                session.add(log)
    session.commit()
    session.refresh(order)
    return order

# ─── Inventory Routes ─────────────────────────────────────────────────────────
@app.get("/inventory/logs")
def inventory_logs(
    product_id: Optional[int] = None,
    skip: int = 0, limit: int = 100,
    session: Session = Depends(get_session),
    _=Depends(get_current_user)
):
    query = select(InventoryLog)
    if product_id:
        query = query.where(InventoryLog.product_id == product_id)
    logs = session.exec(query.order_by(InventoryLog.created_at.desc()).offset(skip).limit(limit)).all()
    result = []
    for log in logs:
        d = log.model_dump()
        d["product_name"] = log.product.name if log.product else ""
        result.append(d)
    return result

@app.post("/inventory/adjust")
def adjust_inventory(data: InventoryAdjust, session: Session = Depends(get_session), _=Depends(get_current_user)):
    product = session.get(Product, data.product_id)
    if not product:
        raise HTTPException(404)
    product.stock_quantity += data.quantity
    log = InventoryLog(
        product_id=data.product_id,
        type="adjustment",
        quantity=data.quantity,
        note=data.note or "Điều chỉnh thủ công"
    )
    session.add(log)
    session.commit()
    return {"stock_quantity": product.stock_quantity}

# ─── Reports Routes ───────────────────────────────────────────────────────────
@app.get("/reports/dashboard")
def dashboard(session: Session = Depends(get_session), _=Depends(get_current_user)):
    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)
    month_start = datetime(now.year, now.month, 1)

    all_orders = session.exec(select(Order).where(Order.status != "cancelled")).all()
    today_orders = [o for o in all_orders if o.created_at >= today_start]
    month_orders = [o for o in all_orders if o.created_at >= month_start]

    today_revenue = sum(o.subtotal_amount for o in today_orders)
    month_revenue = sum(o.subtotal_amount for o in month_orders)

    # profit
    def calc_profit(orders):
        profit = 0
        for o in orders:
            for item in o.items:
                profit += (item.unit_price - item.cost_price) * item.quantity
        return profit

    total_products = session.exec(select(Product).where(Product.is_active == True)).all()
    low_stock = [p for p in total_products if p.stock_quantity < 10]

    recent_orders = session.exec(
        select(Order).order_by(Order.created_at.desc()).limit(5)
    ).all()

    return {
        "today_revenue": today_revenue,
        "today_profit": calc_profit(today_orders),
        "today_orders": len(today_orders),
        "month_revenue": month_revenue,
        "month_profit": calc_profit(month_orders),
        "month_orders": len(month_orders),
        "total_products": len(total_products),
        "low_stock_count": len(low_stock),
        "low_stock_products": [{"id": p.id, "name": p.name, "stock": p.stock_quantity} for p in low_stock],
        "recent_orders": [{"id": o.id, "order_number": o.order_number, "customer_name": o.customer_name, "total_amount": o.total_amount, "status": o.status, "created_at": o.created_at.isoformat()} for o in recent_orders]
    }

@app.get("/reports/monthly")
def monthly_report(year: int = None, session: Session = Depends(get_session), _=Depends(get_current_user)):
    if not year:
        year = datetime.utcnow().year
    result = []
    for month in range(1, 13):
        start = datetime(year, month, 1)
        if month == 12:
            end = datetime(year + 1, 1, 1)
        else:
            end = datetime(year, month + 1, 1)
        orders = session.exec(
            select(Order).where(
                Order.status != "cancelled",
                Order.created_at >= start,
                Order.created_at < end
            )
        ).all()
        revenue = sum(o.subtotal_amount for o in orders)
        cost = sum(item.cost_price * item.quantity for o in orders for item in o.items)
        profit = sum((item.unit_price - item.cost_price) * item.quantity for o in orders for item in o.items)
        result.append({
            "month": month,
            "year": year,
            "revenue": revenue,
            "cost": cost,
            "profit": profit,
            "order_count": len(orders)
        })
    return result
