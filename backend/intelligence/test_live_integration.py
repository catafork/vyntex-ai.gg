from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APITestCase
from retailers.models import Retailer
from products.models import Product

User = get_user_model()


class LiveWorkspaceTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="shoptest", password="Test-shop#ab12345")
        self.other = User.objects.create_user(username="othershop", password="Test-shop#ab12345")
        self.admin = User.objects.create_superuser(username="platformtest", password="Admin#test12345")
        self.shop = Retailer.objects.create(owner=self.user, shop_name="Test Mart", owner_name="Shop", email="test@example.com", phone="1234567890", address="Nepal", business_type="Grocery")
        self.other_shop = Retailer.objects.create(owner=self.other, shop_name="Other Mart", owner_name="Other", email="other@example.com", phone="1234567891", address="Nepal", business_type="Grocery")
        self.client.force_authenticate(self.user)

    def test_live_flow(self):
        r = self.client.get("/api/auth/me/")
        self.assertEqual(r.status_code, 200)
        self.assertFalse(r.data["is_admin"])
        payload = dict(retailer=self.shop.pk, name="Rice", sku="R-1", category="Food", purchase_price="50.00", selling_price="70.00", stock_quantity=5, warehouse_quantity=10, minimum_stock=2)
        r = self.client.post("/api/products/", payload, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        p = r.data["id"]
        r = self.client.post(f"/api/products/{p}/transfer/", {"direction":"shop","quantity":3}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(r.data["stock_quantity"], 8)
        self.assertEqual(r.data["warehouse_quantity"], 7)
        r = self.client.post("/api/customers/", {"retailer":self.shop.pk,"name":"Test","phone":"9800000001","address":"Nepal","credit_limit":"1000.00"}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        customer = r.data["id"]
        r = self.client.post("/api/sales/checkout/", {"retailer_id":self.shop.pk,"payment_method":"credit","customer_id":customer,"items":[{"product_id":p,"quantity":2}]}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(Product.objects.get(pk=p).stock_quantity, 6)
        r = self.client.post(f"/api/customers/{customer}/repay/", {"amount":"20.00","note":"test"}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        r = self.client.post("/api/expenses/", {"retailer":self.shop.pk,"title":"Electricity","category":"electricity","amount":"10.00","payment_method":"cash","expense_date":timezone.localdate().isoformat()}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        r = self.client.get(f"/api/intelligence/dashboard/?retailer={self.shop.pk}&days=30")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(float(r.data["summary"]["revenue"]),140)
        self.assertEqual(float(r.data["summary"]["net_profit"]),30)
        self.assertEqual(float(r.data["summary"]["outstanding_credit"]),120)
        r = self.client.get(f"/api/intelligence/forecast/?retailer={self.shop.pk}")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(len(r.data["product_forecasts"]), 1)
        for endpoint in [f"/api/intelligence/dashboard/?retailer={self.other_shop.pk}", f"/api/intelligence/forecast/?retailer={self.other_shop.pk}"]:
            self.assertEqual(self.client.get(endpoint).status_code, 404)
        self.assertEqual(self.client.get("/api/intelligence/admin/dashboard/").status_code,403)
        self.assertEqual(self.client.get("/api/intelligence/admin/retailers/").status_code,403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get("/api/intelligence/admin/dashboard/").status_code,200)
        self.assertEqual(self.client.get("/api/intelligence/admin/retailers/").status_code,200)
        r = self.client.patch(f"/api/intelligence/admin/retailers/{self.shop.pk}/", {"is_active":False}, format="json")
        self.assertEqual(r.status_code,200,r.data)
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.get(f"/api/intelligence/dashboard/?retailer={self.shop.pk}").status_code,404)

    def test_bulk_atomic(self):
        head="name,sku,category,purchase_price,selling_price,stock_quantity\n"
        r=self.client.post("/api/products/import-csv/",{"retailer":self.shop.pk,"csv":head+"Rice,R1,Food,50,60,5\nOil,O1,Food,90,100,5"},format="json")
        self.assertEqual(r.status_code,201,r.data)
        self.assertEqual(Product.objects.filter(retailer=self.shop).count(),2)
        r=self.client.post("/api/products/import-csv/",{"retailer":self.shop.pk,"csv":head+"Tea,T1,Food,10,20,5\nRice,R1,Food,50,60,5"},format="json")
        self.assertEqual(r.status_code,400,r.data)
        self.assertFalse(Product.objects.filter(retailer=self.shop,sku="T1").exists())
        r=self.client.post("/api/products/import-csv/",{"retailer":self.other_shop.pk,"csv":head+"Tea,T1,Food,10,20,5"},format="json")
        self.assertEqual(r.status_code,400,r.data)
