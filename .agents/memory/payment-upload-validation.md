---
name: Public payment receipt uploads
description: Durable constraints for customer-uploaded payment receipts and order references.
---

Customer-uploaded payment receipts must use a public, image-only upload path and the order API must validate that the saved URL belongs to that upload namespace.

**Why:** Checkout cannot require admin credentials, while accepting arbitrary external receipt URLs would weaken payment-review integrity.

**How to apply:** Keep file-size/MIME checks at upload time, return JSON `400` responses for Multer validation failures, and revalidate receipt URLs on order creation.