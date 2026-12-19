from decimal import Decimal
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APITestCase
from products.models import Product
from retailers.models import Retailer
from sales.models import Sale
from expenses.models import Expense
from customers.models import Customer, CreditTransaction


class CommandCenterTests(APITestCase):
    base = "/api/intelligence/admin/"

    def setUp(self):
        User = get_user_model()
        self.admin = User.objects.create_superuser(username="commandadmin")
        self.owner = User.objects.create_user(username="owner")
        self.staff = User.objects.create_user(username="staff", is_staff=True)
        self.shop = Retailer.objects.create(owner=self.owner, shop_name="First Mart", owner_name="Owner", email="first@example.com", phone="1234567890", address="Nepal")
        self.other = Retailer.objects.create(owner=self.staff, shop_name="Second Mart", owner_name="Staff", email="second@example.com", phone="1234567891", address="Nepal")
        for shop, amount in [(self.shop, 100), (self.other, 200)]:
            Sale.objects.create(retailer=shop, payment_method="cash", total_amount=amount, total_profit=amount/2)
        Product.objects.create(retailer=self.shop, name="Tea", sku="T1", category="Food", purchase_price=10, selling_price=20, stock_quantity=0, warehouse_quantity=4)
        Expense.objects.create(retailer=self.shop, title="Rent", amount=10, category="rent", expense_date=timezone.localdate())
        customer = Customer.objects.create(retailer=self.shop, name="Customer", outstanding_balance=20)
        CreditTransaction.objects.create(customer=customer, transaction_type="repayment", amount=5, balance_after=20)
        self.client.force_authenticate(self.admin)

    def test_scoped_reporting(self):
        all_shops = self.client.get(self.base+"dashboard/?days=7")
        self.assertEqual(all_shops.status_code, 200)
        self.assertEqual(all_shops.data["summary"]["retailer_sales"], Decimal("300"))
        scoped = self.client.get(self.base+f"dashboard/?days=7&retailer={self.shop.pk}")
        self.assertEqual(scoped.status_code, 200)
        self.assertEqual(scoped.data["summary"]["retailer_sales"], Decimal("100"))
        self.assertEqual(scoped.data["summary"]["net_profit"], Decimal("40"))
        self.assertEqual(scoped.data["summary"]["warehouse_units"], 4)
        self.assertEqual(scoped.data["summary"]["total_repayments"], Decimal("5"))

    def test_read_only_records_and_filters(self):
        for key in ("sales", "expenses", "inventory", "customers", "repayments", "users"):
            result = self.client.get(self.base+f"records/{key}/?retailer={self.shop.pk}")
            self.assertEqual(result.status_code, 200, result.data)
            self.assertEqual(result.data["count"], 1)
            self.assertNotIn("password", result.data["results"][0])
        result = self.client.get(self.base+"records/inventory/?status=out&q=Tea")
        self.assertEqual(result.data["count"], 1)
        result = self.client.get(self.base+"records/inventory/?status=low")
        self.assertEqual(result.data["count"], 0)
        self.assertEqual(self.client.post(self.base+"records/sales/", {}, format="json").status_code, 405)
        self.assertEqual(self.client.get(self.base+"records/sales/?days=0").status_code, 400)

    def test_permission_boundaries(self):
        endpoints = ["dashboard/", "records/sales/", "records/users/", "records/inventory/", "health/", f"forecast/?retailer={self.shop.pk}", "retailers/"]
        for user in (self.owner, self.staff):
            self.client.force_authenticate(user)
            for endpoint in endpoints:
                self.assertEqual(self.client.get(self.base+endpoint).status_code, 403, endpoint)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(self.base+"health/").status_code, 200)
        self.assertEqual(self.client.get(self.base+f"forecast/?retailer={self.shop.pk}").status_code, 200)
        self.assertEqual(self.client.get(self.base+"forecast/").status_code, 400)
        self.assertEqual(self.client.get(self.base+"dashboard/?retailer=invalid").status_code, 400)
        self.assertEqual(self.client.get(self.base+"dashboard/?retailer=999999").status_code, 404)

    def test_edit_retailer_preserves_owner(self):
        response = self.client.patch(self.base+f"retailers/{self.shop.pk}/", {"shop_name": "New name"}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.shop.refresh_from_db()
        self.assertEqual(self.shop.shop_name, "New name")
        self.assertEqual(self.shop.owner_id, self.owner.pk)

    def test_previous_period_and_product_rankings(self):
        from datetime import timedelta
        from sales.models import SaleItem
        old = Sale.objects.create(retailer=self.shop, total_amount=80, total_profit=20)
        Sale.objects.filter(pk=old.pk).update(created_at=timezone.now()-timedelta(days=8))
        current = Sale.objects.filter(retailer=self.shop).exclude(pk=old.pk).first()
        product = Product.objects.get(retailer=self.shop)
        SaleItem.objects.create(sale=current, product=product, quantity=2, purchase_price=10, selling_price=20, subtotal=40, profit=20)
        response = self.client.get(self.base+f"dashboard/?days=7&retailer={self.shop.pk}")
        self.assertEqual(response.status_code, 200, response.data)
        d = response.data
        self.assertEqual(d["comparison"]["retailer_sales"], Decimal("80"))
        self.assertEqual(sum(x["previous_revenue"] for x in d["charts"]["daily_trends"]), Decimal("80"))
        self.assertEqual(d["summary"]["inventory_value"], Decimal("40"))
        self.assertEqual(d["charts"]["top_products"][0]["units"], 2)
        self.assertEqual(len(d["recent_sales"]), 1)
        self.assertEqual(d["risk_preview"][0]["name"], "Tea")
        invoice = self.client.get(self.base+f"invoices/{current.pk}/")
        self.assertEqual(invoice.status_code, 200, invoice.data)
        self.assertEqual(invoice.data["items"][0]["quantity"], 2)
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.get(self.base+f"invoices/{current.pk}/").status_code, 403)

    def test_account_status_and_activity_log(self):
        from django.contrib.admin.models import LogEntry
        owner_url = self.base+f"accounts/{self.owner.pk}/status/"
        response = self.client.patch(owner_url, {"is_active":False}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.owner.refresh_from_db()
        self.assertFalse(self.owner.is_active)
        self.assertEqual(LogEntry.objects.count(), 1)
        self.assertEqual(self.client.patch(owner_url, {"is_active":False}, format="json").status_code, 200)
        self.assertEqual(LogEntry.objects.count(), 1)
        for protected in (self.admin, self.staff):
            response = self.client.patch(self.base+f"accounts/{protected.pk}/status/", {"is_active":False}, format="json")
            self.assertEqual(response.status_code, 403)
        response = self.client.patch(self.base+f"retailers/{self.shop.pk}/", {"is_active":False}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(LogEntry.objects.count(), 2)
        audit = self.client.get(self.base+"records/activity/?days=7")
        self.assertEqual(audit.status_code, 200, audit.data)
        self.assertEqual(audit.data["count"], 2)
        self.assertIn("deactivated", audit.data["results"][0]["change_message"])
        self.client.force_authenticate(self.staff)
        self.assertEqual(self.client.get(self.base+"records/activity/").status_code, 403)
        self.assertEqual(self.client.patch(owner_url, {"is_active":True}, format="json").status_code, 403)

    def test_real_token_login_and_revoked_account_access(self):
        password = "Validation-only#9237"
        self.owner.set_password(password)
        self.owner.save(update_fields=["password"])
        self.admin.set_password(password)
        self.admin.save(update_fields=["password"])
        self.client.force_authenticate(None)
        old_login = self.client.post("/api/auth/login/", {"username":self.owner.username,"password":password}, format="json")
        self.assertEqual(old_login.status_code, 200, old_login.data)
        owner_token = old_login.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION="Bearer "+owner_token)
        self.assertEqual(self.client.get(self.base+"dashboard/").status_code, 403)
        admin_login = self.client.post("/api/auth/login/", {"username":self.admin.username,"password":password}, format="json")
        self.assertEqual(admin_login.status_code, 200, admin_login.data)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer "+admin_login.data["access"])
        self.assertEqual(self.client.get(self.base+"dashboard/").status_code, 200)
        self.assertEqual(self.client.patch(self.base+f"accounts/{self.owner.pk}/status/", {"is_active":False}, format="json").status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer "+owner_token)
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)
        self.client.credentials()
        disabled_login = self.client.post("/api/auth/login/", {"username":self.owner.username,"password":password}, format="json")
        self.assertEqual(disabled_login.status_code, 401)
