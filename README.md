# Jugzu Store - E-Commerce Website 🛍️

Welcome to **Jugzu Store**, a fully functional e-commerce website built with Angular 19. This platform features a complete shopping experience with dynamic products, categories, multiple payment options, and an admin panel.

## 🎨 Features

### Customer Features
- **Product Catalog**: Browse products with dynamic categories and filtering
- **Product Search & Filtering**: Search by name, filter by category, sort by price and rating
- **Shopping Cart**: Add/remove items, update quantities, persistent cart storage
- **Mobile Login**: Secure authentication using 10-digit mobile numbers
- **Delivery Address Management**: Save multiple delivery addresses
- **Checkout Process**: Complete checkout flow with delivery date selection
- **Multiple Payment Options**:
  - 💳 Cash on Delivery (COD)
  - 🔵 Google Pay
  - 📱 PhonePe
  - 🟠 Paytm
- **Order Tracking**: View order status and delivery information
- **User Profile**: Manage personal information and saved addresses

### Admin Features
- **Dashboard Overview**: View key metrics (products, categories, orders, revenue)
- **Product Management**: Add, edit, delete products
- **Category Management**: Create and manage product categories
- **Order Management**: Track and update order statuses
- **Payment Management**: Monitor payment statuses

### Design Features
- **Golden Theme**: Elegant golden color scheme (#D4AF37) with white text
- **Responsive Design**: Fully responsive on mobile, tablet, and desktop
- **Smooth Animations**: Hover effects and transitions throughout

## 🛠️ Tech Stack

- **Framework**: Angular 19.2
- **Styling**: CSS3 with golden theme
- **State Management**: RxJS Observables
- **Storage**: Browser localStorage
- **Components**: Modern Angular standalone components

## 🚀 Quick Start

### Development Server
```bash
npm install
npm start
```
Navigate to `http://localhost:4200/`

### Build for Production
```bash
ng build
```

## 📱 How to Use

### As a Customer
1. Browse products in the Shop section
2. Use mobile number to login (any 10-digit number, e.g., 9999999999)
3. Add products to cart
4. Proceed to checkout
5. Select delivery address and payment method
6. Track your orders

### As an Admin
1. Visit `/admin` page
2. Manage products, categories, and orders
3. View dashboard statistics

## 💳 Payment Methods

- **Cash on Delivery**: Pay on delivery
- **Google Pay**: Instant payment
- **PhonePe**: Instant payment with cashback
- **Paytm**: Secure UPI and wallet payments

## 🎨 Theme Colors

- Primary Gold: #D4AF37
- Dark Gold: #C19A2D
- Light Gold: #FFF9E6
- Text: White on gold, Dark (#333) on light

## 📦 Project Structure

```
src/app/
├── models/           # Data models
├── services/         # Business logic
├── components/       # Customer pages
├── admin/           # Admin panel
└── shared/          # Shared components (navbar)
```

## 🔒 Data Storage

All data is stored in browser localStorage:
- User profiles and authentication
- Shopping cart items
- Order history

⚠️ Data is cleared when browser cache is cleared.

## 📝 Sample Data

**8 Sample Products** across 5 categories with realistic pricing and discounts.

---

**Built with ❤️ using Angular 19** 🚀

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
