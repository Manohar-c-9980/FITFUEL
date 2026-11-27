import nodemailer from "nodemailer";

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

export async function sendOrderNotificationEmail(order) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn("⚠️  Email not configured. Skipping email notification.");
    return;
  }

  const itemRows = order.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #2a2a2a;">${item.foodName}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #2a2a2a;text-align:center;">${item.quantity}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #2a2a2a;text-align:right;">₹${Number(item.unitPrice).toFixed(2)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #2a2a2a;text-align:right;">₹${Number(item.subtotal).toFixed(2)}</td>
        </tr>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="background:#0a0a0a;color:#fff;font-family:Arial,sans-serif;margin:0;padding:20px;">
  <div style="max-width:600px;margin:0 auto;background:#111;border-radius:12px;overflow:hidden;border:1px solid #39ff14;">
    <div style="background:#39ff14;padding:20px;text-align:center;">
      <h1 style="color:#0a0a0a;margin:0;font-size:24px;">🍽️ New FitFuel Order!</h1>
    </div>
    <div style="padding:24px;">
      <p style="color:#aaa;margin-bottom:4px;">Order Number</p>
      <h2 style="color:#39ff14;margin:0 0 20px;">#${order.orderNumber}</h2>
      
      <div style="display:flex;gap:20px;flex-wrap:wrap;margin-bottom:20px;">
        <div>
          <p style="color:#aaa;margin:0 0 4px;font-size:12px;">CUSTOMER</p>
          <p style="margin:0;font-weight:bold;">${order.deliveryAddress?.fullName || order.user?.name || "N/A"}</p>
          <p style="margin:0;color:#aaa;font-size:13px;">${order.user?.email || ""}</p>
          <p style="margin:0;color:#aaa;font-size:13px;">${order.deliveryAddress?.phone || order.user?.phone || ""}</p>
        </div>
        <div>
          <p style="color:#aaa;margin:0 0 4px;font-size:12px;">PAYMENT</p>
          <p style="margin:0;font-weight:bold;color:${order.paymentStatus === "PAID" ? "#39ff14" : "#ffa500"};">${order.paymentStatus}</p>
          <p style="margin:0;color:#aaa;font-size:13px;">${order.paymentMethod}</p>
        </div>
        <div>
          <p style="color:#aaa;margin:0 0 4px;font-size:12px;">DELIVERY</p>
          <p style="margin:0;font-weight:bold;">${order.deliveryMode}</p>
        </div>
      </div>

      ${
        order.deliveryAddress
          ? `<div style="background:#1a1a1a;border-radius:8px;padding:12px;margin-bottom:20px;">
        <p style="color:#aaa;margin:0 0 4px;font-size:12px;">DELIVERY LOCATION</p>
        <p style="margin:0;">${typeof order.deliveryAddress === "string" ? order.deliveryAddress : [order.deliveryAddress.addressLine1, order.deliveryAddress.addressLine2, order.deliveryAddress.city, order.deliveryAddress.pincode].filter(Boolean).join(", ") || "GPS Location Provided"}</p>
        ${order.deliveryAddress.mapUrl ? `<p style="margin:8px 0 0;"><a href="${order.deliveryAddress.mapUrl}" style="color:#39ff14;font-weight:bold;text-decoration:none;">📍 Open Location in Google Maps</a></p>` : ""}
        ${order.deliveryInstructions ? `<p style="margin:6px 0 0;color:#aaa;font-size:12px;">Note: ${order.deliveryInstructions}</p>` : ""}
      </div>`
          : ""
      }

      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
        <thead>
          <tr style="background:#1a1a1a;">
            <th style="padding:10px 12px;text-align:left;color:#aaa;font-size:12px;">ITEM</th>
            <th style="padding:10px 12px;text-align:center;color:#aaa;font-size:12px;">QTY</th>
            <th style="padding:10px 12px;text-align:right;color:#aaa;font-size:12px;">UNIT</th>
            <th style="padding:10px 12px;text-align:right;color:#aaa;font-size:12px;">TOTAL</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>
      
      <div style="text-align:right;border-top:2px solid #39ff14;padding-top:12px;">
        <p style="margin:4px 0;color:#aaa;">Subtotal: ₹${Number(order.subtotal).toFixed(2)}</p>
        <p style="margin:4px 0;color:#aaa;">Delivery: ₹${Number(order.deliveryCharge).toFixed(2)}</p>
        <p style="margin:4px 0;font-size:20px;font-weight:bold;color:#39ff14;">Total: ₹${Number(order.totalAmount).toFixed(2)}</p>
      </div>

      <div style="margin-top:24px;padding:12px;background:#1a1a1a;border-radius:8px;text-align:center;">
        <p style="margin:0;color:#aaa;font-size:13px;">Login to your admin dashboard to manage this order.</p>
      </div>
    </div>
    <div style="background:#0a0a0a;padding:12px;text-align:center;">
      <p style="margin:0;color:#555;font-size:12px;">FitFuel — Eat Clean. Train Hard. Build Your Strength.</p>
    </div>
  </div>
</body>
</html>`;

  try {
    await getTransporter().sendMail({
      from: `"${process.env.FROM_NAME || "FitFuel Orders"}" <${process.env.SMTP_USER}>`,
      to: process.env.OWNER_EMAIL || process.env.SMTP_USER,
      subject: `🍽️ New Order #${order.orderNumber} — ₹${Number(order.totalAmount).toFixed(2)} (${order.paymentStatus})`,
      html,
    });
    console.log(`📧 Order notification email sent for #${order.orderNumber}`);
  } catch (err) {
    console.error("❌ Email notification failed:", err.message);
  }
}

export async function sendOrderConfirmationEmail(order) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS || !order.user?.email) return;

  const html = `
<!DOCTYPE html>
<html>
<body style="background:#0a0a0a;color:#fff;font-family:Arial,sans-serif;margin:0;padding:20px;">
  <div style="max-width:580px;margin:0 auto;background:#111;border-radius:12px;overflow:hidden;border:1px solid #39ff14;">
    <div style="background:#39ff14;padding:20px;text-align:center;">
      <h1 style="color:#0a0a0a;margin:0;">Order Confirmed! 🎉</h1>
    </div>
    <div style="padding:24px;">
      <p>Hi <strong>${order.user.name}</strong>,</p>
      <p>Your order <strong style="color:#39ff14;">#${order.orderNumber}</strong> has been received and is being processed.</p>
      <p style="font-size:20px;font-weight:bold;color:#39ff14;">Total: ₹${Number(order.totalAmount).toFixed(2)}</p>
      <p style="color:#aaa;">Payment: ${order.paymentMethod === "COD" ? "Cash on Delivery" : "Paid Online"}</p>
      <p>Thank you for choosing FitFuel! Fuel your body. Build your strength. 💪</p>
    </div>
  </div>
</body>
</html>`;

  try {
    await getTransporter().sendMail({
      from: `"FitFuel" <${process.env.SMTP_USER}>`,
      to: order.user.email,
      subject: `Order Confirmed #${order.orderNumber} — FitFuel`,
      html,
    });
  } catch (err) {
    console.error("❌ Customer confirmation email failed:", err.message);
  }
}
