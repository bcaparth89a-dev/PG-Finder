import React, { useEffect, useState, useRef } from "react";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import { useParams, useNavigate } from "react-router-dom";
import QRCode from "react-qr-code";
import emailjs from "@emailjs/browser";
import axios from "axios";
// PDF.js
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker?url";
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

// ✅ API BASE URL for Render backend
const API_BASE = "https://pgfinder-backend-uyhs.onrender.com";

// PDF.co
const PDFCO_API_KEY =
  "bcaparth89a@gmail.com_1ODWy4deJM8f27V6AWh34pfQApfcWvUCiSmEvVM8v3J4CZwIo6Dh8RIUzxKelnwr";

// EmailJS
const EMAILJS_PUBLIC_KEY = "9yD-VXDMEdLKAux4d";
const EMAILJS_SERVICE_ID = "service_q5dxws7";
const EMAILJS_TENANT_TEMPLATE_ID = "template_1uhl56d";
const EMAILJS_OWNER_TEMPLATE_ID = "template_llzwq15";

// Cloudinary
const CLOUDINARY_CLOUD_NAME = "dzwophihp";
const CLOUDINARY_UPLOAD_PRESET = "pg_finder";
const CLOUDINARY_IMAGE_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

// Helper: build download URL with fl_attachment
const makeDownloadUrl = (secureUrl, filename = "Invoice.png") => {
  if (!secureUrl) return "";
  const parts = secureUrl.split("upload/");
  if (parts.length !== 2) return secureUrl;
  return `${parts[0]}upload/fl_attachment:${encodeURIComponent(filename)}${
    parts[1]
  }`;
};

function Payment() {
  const navigate = useNavigate();
  const { tenantEmail, ownerEmail } = useParams();
  const fileInputRef = useRef(null);

  // States
  const [tenant, setTenant] = useState(null);
  const [owner, setOwner] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [resultMsg, setResultMsg] = useState("");
  const [cachedCloudinaryUrl, setCachedCloudinaryUrl] = useState(null);
  const [cachedCloudinaryPublicId, setCachedCloudinaryPublicId] =
    useState(null);
  const [cachedPDF, setCachedPDF] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [downloadingPDF, setDownloadingPDF] = useState(false);

  // NEW STATES
  const [ownerUpiId, setOwnerUpiId] = useState("");
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  const [screenshotCloudinaryUrl, setScreenshotCloudinaryUrl] = useState(null);
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);

  // Generate invoice number
  useEffect(() => {
    if (!tenantEmail || !ownerEmail) return;
    const ts = Date.now();
    const shortTenant = tenantEmail.split("@")[0].replace(/[^a-zA-Z0-9]/g, "");
    const shortOwner = ownerEmail.split("@")[0].replace(/[^a-zA-Z0-9]/g, "");
    const newInvoiceNo = `PGF-${shortTenant}-${shortOwner}-${ts}`;
    setInvoiceNumber(newInvoiceNo);
  }, [tenantEmail, ownerEmail]);

  // Update time
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Initialize EmailJS
  useEffect(() => {
    emailjs.init(EMAILJS_PUBLIC_KEY);
  });

  // Fetch data
  async function fetchData() {
    setLoading(true);
    try {
      const tenantSnap = tenantEmail
        ? await getDoc(doc(db, "tenants", tenantEmail))
        : null;
      const ownerSnap = ownerEmail
        ? await getDoc(doc(db, "owners", ownerEmail))
        : null;

      if (tenantSnap?.exists()) setTenant(tenantSnap.data());
      if (ownerSnap?.exists()) {
        const ownerData = ownerSnap.data();
        setOwner(ownerData);
        setOwnerUpiId(ownerData.upiId);
      }

      const adminsSnapshot = await getDocs(collection(db, "admins"));
      const adminsList = [];
      adminsSnapshot.forEach((adminDoc) => {
        const data = adminDoc.data();
        if (data.name && data.email) {
          adminsList.push({ name: data.name, email: data.email });
        }
      });
      setAdmins(adminsList);
    } catch (err) {
      console.error("Firestore fetch error:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [tenantEmail, ownerEmail]);

  if (loading || !tenant || !owner || !invoiceNumber) {
    return <p className="text-center mt-10">Loading invoice data...</p>;
  }

  // Calculations
  const rupee = "₹";
  const rent = Number(owner?.rent) || 0;
  const deposit = rent * 2;
  const platformCharges = Math.round(rent * 0.02);
  const totalAmount = rent + deposit + platformCharges;
  const invoiceDate = new Date().toLocaleDateString();
  const formattedTime = currentTime.toLocaleTimeString();

  const productsDetails = [
    {
      productCode: "RENT",
      name: "Monthly Rent",
      quantity: 1,
      perproductprice: rent,
      Price: rent,
    },
    {
      productCode: "DEP",
      name: "Security Deposit (2 months)",
      quantity: 1,
      perproductprice: deposit,
      Price: deposit,
    },
    {
      productCode: "PC",
      name: "Platform Charges (2%)",
      quantity: 1,
      perproductprice: platformCharges,
      Price: platformCharges,
    },
  ];

  const subtotal = rent + deposit + platformCharges;
  const discount = 0;
  const total = totalAmount;

  const adminSupportStr =
    admins.length === 0
      ? "support@pgfinder.com"
      : admins.map((admin) => `${admin.name} (${admin.email})`).join(", ");

  // Screenshot upload to Cloudinary (owner-specific folder)
  const uploadScreenshotToCloudinary = async (imageFile) => {
    if (!imageFile) {
      console.error("❌ No file provided");
      return null;
    }

    console.log(
      "📤 Uploading file:",
      imageFile.name,
      imageFile.size,
      imageFile.type
    );

    // File validation
    if (imageFile.size === 0) {
      console.error("❌ Empty file");
      return null;
    }
    if (imageFile.size > 10 * 1024 * 1024) {
      // 10MB
      alert("File too large! Max 10MB");
      return null;
    }

    setUploadingScreenshot(true);

    const sanitizedEmail = tenantEmail.replace(/[@.]/g, "");
    const sanitizedName = tenant.fullName.replace(/[^a-zA-Z0-9]/g, "");
    const sanitizedOwner = ownerEmail.replace(/[@.]/g, "");
    const folderPath = `pg-finder/owners/${sanitizedOwner}/tenants/${sanitizedEmail}/${sanitizedName}/screenshots/${invoiceNumber}`;

    const formData = new FormData();
    formData.append("file", imageFile);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    formData.append("folder", folderPath);

    try {
      const response = await fetch(CLOUDINARY_IMAGE_UPLOAD_URL, {
        method: "POST",
        body: formData,
      });

      // **FIX 1: CHECK RESPONSE STATUS**
      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Cloudinary ERROR:", response.status, errorText);
        alert(`Upload failed: ${response.status} - ${errorText.slice(0, 100)}`);
        return null;
      }

      const data = await response.json();

      if (data.secure_url) {
        setScreenshotCloudinaryUrl(data.secure_url);
        console.log("✅ Screenshot uploaded:", data.secure_url);
        return data.secure_url;
      }

      console.error("❌ No secure_url in response:", data);
      return null;
    } catch (err) {
      console.error("💥 Upload error:", err);
      return null;
    } finally {
      setUploadingScreenshot(false);
    }
  };

  // Download PDF
  const handleDownloadPDF = async () => {
    setDownloadingPDF(true);
    try {
      const pdfBlob = await generatePDF();
      if (!pdfBlob) {
        alert("Failed to generate PDF");
        return;
      }
      const localUrl = URL.createObjectURL(pdfBlob);
      const a = document.createElement("a");
      a.href = localUrl;
      a.download = `Invoice-${invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(localUrl);
      console.log("PDF downloaded successfully!");
    } catch (error) {
      console.error("PDF download failed:", error);
      alert("Failed to download PDF");
    } finally {
      setDownloadingPDF(false);
    }
  };

  // Generate PDF
  const generatePDF = async () => {
    if (cachedPDF) return cachedPDF;

    const tableRows = productsDetails
      .map(
        (product) => `
        <tr>
          <td style="text-align: center; padding: 8px 6px; border: 1px solid #e5e7eb">${
            product.productCode
          }</td>
          <td style="text-align: left; padding: 8px 12px; border: 1px solid #e5e7eb">${
            product.name
          }</td>
          <td style="text-align: center; padding: 8px 6px; border: 1px solid #e5e7eb">${
            product.quantity
          }</td>
          <td style="text-align: right; padding: 8px 6px; border: 1px solid #e5e7eb">${rupee}${product.perproductprice.toLocaleString()}</td>
          <td style="text-align: right; padding: 8px 6px; border: 1px solid #e5e7eb; font-weight: 600">${rupee}${product.Price.toLocaleString()}</td>
        </tr>
      `
      )
      .join("");

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>PG Finder Invoice</title>
    <style>
        @page { size: A4; margin: 15mm; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: 12px; color: #1f2937; line-height: 1.4; background: white; }
        .invoice-container { max-width: 210mm; margin: 0 auto; padding: 20px; background: white; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 25px; padding-bottom: 15px; border-bottom: 3px solid #059669; }
        .logo-space { width: 80px; height: 60px; border: 2px dashed #d1d5db; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #6b7280; border-radius: 8px; }
        .company-info { text-align: right; flex: 1; margin-left: 20px; }
        .company-name { font-size: 28px; font-weight: 800; color: #059669; margin-bottom: 5px; letter-spacing: -0.5px; }
        .company-details { font-size: 11px; color: #4b5563; line-height: 1.3; }
        .company-details a { color: #059669 !important; text-decoration: underline; }
        .bill-type { background: linear-gradient(135deg, #059669, #047857); color: white; padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 12px; margin-top: 10px; display: inline-block; }
        .invoice-details { display: flex; justify-content: space-between; background: #f8fafc; padding: 15px; border-radius: 12px; margin-bottom: 20px; border-left: 4px solid #059669; }
        .invoice-meta p { margin: 3px 0; font-size: 13px; font-weight: 500; }
        .customer-info h3 { color: #059669; margin-bottom: 8px; font-size: 14px; }
        .customer-info p { margin: 4px 0; font-size: 12px; }
        .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
        .items-table th { background: linear-gradient(135deg, #059669, #047857); color: white; padding: 12px 8px; font-weight: 600; font-size: 11px; text-align: center; letter-spacing: 0.5px; }
        .items-table td { padding: 10px 8px; border-bottom: 1px solid #e5e7eb; text-align: center; }
        .items-table td:first-child { text-align: center; width: 12%; }
        .items-table td:nth-child(2) { text-align: left; width: 48%; }
        .items-table td:nth-child(3) { width: 10%; }
        .items-table td:nth-child(4), .items-table td:nth-child(5) { text-align: right; width: 15%; }
        .items-table tr:nth-child(even) { background: #f8fafc; }
        .items-table tr:last-child td { border-bottom: none; }
        .summary-section { background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 2px solid #059669; border-radius: 12px; padding: 20px; margin-bottom: 20px; }
        .summary-title { font-size: 16px; font-weight: 700; color: #047857; margin-bottom: 15px; text-align: center; padding-bottom: 8px; border-bottom: 2px solid #059669; }
        .summary-row { display: flex; justify-content: space-between; margin: 8px 0; font-size: 13px; font-weight: 500; }
        .summary-total { font-size: 18px !important; font-weight: 800 !important; color: #059669 !important; border-top: 2px solid #059669; padding-top: 10px !important; margin-top: 10px !important; }
        .terms-section { background: #fef3c7; border: 1px solid #f59e0b; border-radius: 10px; padding: 18px; margin-bottom: 20px; }
        .terms-title { color: #b45309; font-weight: 700; margin-bottom: 12px; font-size: 14px; }
        .terms-list { list-style: none; padding: 0; }
        .terms-list li { position: relative; padding-left: 20px; margin-bottom: 8px; font-size: 11.5px; line-height: 1.4; }
        .terms-list li:before { content: "▶"; position: absolute; left: 0; font-size: 12px; }
        .footer-section { text-align: center; padding: 20px 0; border-top: 2px solid #e5e7eb; margin-top: 15px; }
        .footer-title { font-size: 20px; font-weight: 800; color: #059669; margin-bottom: 8px; letter-spacing: 1px; }
        .footer-subtitle { font-size: 13px; color: #4b5563; font-weight: 500; }
        .expiry-notice { background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px; padding: 12px; margin-top: 15px; font-size: 11px; color: #991b1b; font-weight: 600; text-align: center; }
    </style>
</head>
<body>
    <div class="invoice-container">
        <div class="header">
            <div class="logo-space">LOGO SPACE</div>
            <div class="company-info">
                <div class="company-name">PG FINDER</div>
                <div class="company-details">
                    Your PG Booking Platform<br/>
                    India<br/>
                    ${adminSupportStr}<br/>
                    GST ID: 123456789
                </div>
                <div class="bill-type">BILL OF SUPPLY</div>
            </div>
        </div>
        <div class="invoice-details">
            <div class="invoice-meta">
                <p><strong>Invoice No:</strong> ${invoiceNumber}</p>
                <p><strong>Date:</strong> ${invoiceDate}</p>
            </div>
        </div>
        <div class="customer-info">
            <h3>Customer Details</h3>
            <p>${tenant.fullName}</p>
            <p>${tenant.email}</p>
            <p>${tenant.phone}</p>
        </div>
        <table class="items-table">
            <thead>
                <tr>
                    <th>Code</th>
                    <th>Description</th>
                    <th>QTY</th>
                    <th>MRP ${rupee}</th>
                    <th>Amount ${rupee}</th>
                </tr>
            </thead>
            <tbody>
                ${tableRows}
            </tbody>
        </table>
        <div class="summary-section">
            <div class="summary-title">PAYMENT SUMMARY</div>
            <div class="summary-row">
                <span>Gross Amount</span>
                <span>${rupee}${subtotal.toLocaleString()}</span>
            </div>
            <div class="summary-row">
                <span>You Save</span>
                <span>${rupee}${discount.toLocaleString()}</span>
            </div>
            <div class="summary-row summary-total">
                <span>NET TOTAL TO PAY</span>
                <span>${rupee}${total.toLocaleString()}</span>
            </div>
        </div>
        <div class="terms-section">
            <div class="terms-title">TERMS & CONDITIONS</div>
            <ul class="terms-list">
                <li>Payment once made is non-refundable under any circumstances</li>
                <li>No adjustments or modifications without original invoice</li>
                <li>Platform operates under composition scheme - all taxes included</li>
                <li>Bookings confirmed after payment - no cancellations allowed</li>
                <li>Subject to jurisdiction of property location</li>
                <li><strong>Invoice image available for download for 48 HOURS ONLY from generation time</strong></li>
            </ul>
        </div>
        <div class="footer-section">
            <div class="footer-title">THANK YOU FOR CHOOSING PG FINDER</div>
            <div class="footer-subtitle">We look forward to serving you!</div>
            <div class="expiry-notice">
                Invoice image will be automatically deleted from our servers after 48 hours
            </div>
        </div>
    </div>
</body>
</html>`;

    try {
      const response = await axios.post(
        "https://api.pdf.co/v1/pdf/convert/from/html",
        {
          html: htmlContent,
          name: `invoice-${invoiceNumber}-${tenant.fullName}.pdf`,
          async: false,
        },
        {
          headers: {
            "x-api-key": PDFCO_API_KEY,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.data || !response.data.url) {
        throw new Error("PDF.co response invalid");
      }

      const pdfResponse = await fetch(response.data.url);
      const blob = await pdfResponse.blob();
      setCachedPDF(blob);
      return blob;
    } catch (error) {
      console.error("PDF.co PDF generation failed:", error);
      alert("Failed to generate PDF.");
      return null;
    }
  };

  // Convert PDF blob to PNG
  // Convert PDF blob to PNG
  const convertPdfBlobToPng = async (pdfBlob) => {
    const arrayBuffer = await pdfBlob.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);
    const scale = 2;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    // FIX: no `.promise` here
    await page.render({ canvasContext: context, viewport });

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Canvas toBlob failed"));
          resolve(blob);
        },
        "image/png",
        0.95
      );
    });
  };

  // Upload image to Cloudinary
  const uploadImageToCloudinary = async (imageBlob) => {
    if (cachedCloudinaryUrl) return cachedCloudinaryUrl;

    const sanitizedEmail = tenantEmail.replace(/[@.]/g, "");
    const sanitizedName = tenant.fullName.replace(/[^a-zA-Z0-9]/g, "");
    const folderPath = `pg-finder/tenants/${sanitizedEmail}/${sanitizedName}/invoices/${invoiceNumber}`;

    const formData = new FormData();
    formData.append("file", imageBlob, `Invoice-${invoiceNumber}.png`);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    formData.append("folder", folderPath);

    try {
      const response = await fetch(CLOUDINARY_IMAGE_UPLOAD_URL, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.secure_url) {
        setCachedCloudinaryUrl(data.secure_url);
        setCachedCloudinaryPublicId(data.public_id);
        console.log("Cloudinary public_id:", data.public_id);
        return data.secure_url;
      }
      throw new Error("Cloudinary image upload failed");
    } catch (err) {
      console.error("Cloudinary image upload error:", err);
      return null;
    }
  };

  // ✅ UPDATED: Confirm payment with Render backend
  const confirmPaymentWithBackend = async (invoiceUrl, screenshotUrl) => {
    const paymentId = `pg-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    try {
      const response = await axios.post(`${API_BASE}/api/payment/confirm`, {
        tenantEmail,
        ownerEmail,
        paymentAmount: totalAmount,
        paymentId,
        cloudinaryPublicId: cachedCloudinaryPublicId,
        invoiceUrl,
        screenshotUrl,
      });
      console.log("Backend response:", response.data);
      return {
        success: true,
        data: response.data,
        phones: response.data.phones,
      };
    } catch (error) {
      console.warn("Backend failed:", error.response?.data || error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  };

  // Firestore notifications
  const createBookingNotifications = async (imageUrl, screenshotUrl) => {
    try {
      const bookingText = `Booking confirmed: ${tenant.fullName} has booked ${owner.propertyName}.`;
      const invoiceNote =
        "Invoice has been emailed. Please check your email for the attached invoice.";

      await addDoc(collection(db, "adminNotifications"), {
        type: "booking",
        text: `${bookingText} ${invoiceNote}`,
        tenantEmail: tenant.email,
        tenantName: tenant.fullName,
        ownerEmail,
        ownerName: owner.fullName,
        invoiceUrl: imageUrl || null,
        screenshotUrl: screenshotUrl || null,
        createdAt: serverTimestamp(),
        isRead: false,
      });

      await addDoc(collection(db, "ownerNotifications"), {
        type: "booking",
        text: bookingText,
        screenshot: screenshotUrl || "NA",
        ownerEmail,
        tenantEmail: tenant.email,
        tenantName: tenant.fullName,
        relatedOwnerId: ownerEmail,
        invoiceUrl: imageUrl || null,
        screenshotUrl: screenshotUrl || null,
        createdAt: serverTimestamp(),
        isRead: false,
      });

      await addDoc(collection(db, "tenantNotifications"), {
        type: "booking",
        text: `${bookingText} ${invoiceNote}`,
        tenantEmail: tenant.email,
        ownerEmail,
        ownerName: owner.fullName,
        invoiceUrl: imageUrl || null,
        screenshotUrl: screenshotUrl || null,
        createdAt: serverTimestamp(),
        isRead: false,
      });
    } catch (err) {
      console.error("Failed to create booking notifications:", err);
    }
  };

  // Main process
  const handleCompleteInvoiceProcess = async () => {
    if (!paymentScreenshot || !screenshotCloudinaryUrl) {
      alert("Please upload payment screenshot first!");
      fileInputRef.current?.click();
      return;
    }

    setProcessing(true);
    setResultMsg("");
    let backendStatus = "skipped";

    try {
      // Generate PDF and download
      const pdfBlob = await generatePDF();
      if (!pdfBlob) throw new Error("PDF generation failed");

      const localUrl = URL.createObjectURL(pdfBlob);
      const a = document.createElement("a");
      a.href = localUrl;
      a.download = `Invoice-${invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(localUrl);

      // Convert to PNG and upload
      const pngBlob = await convertPdfBlobToPng(pdfBlob);
      const imageUrl = await uploadImageToCloudinary(pngBlob);
      if (!imageUrl) throw new Error("Cloudinary upload failed");

      // Send emails
      await sendEmail(imageUrl, screenshotCloudinaryUrl);

      // Create notifications
      await createBookingNotifications(imageUrl, screenshotCloudinaryUrl);

      // ✅ Confirm payment with Render backend
      const backendResult = await confirmPaymentWithBackend(
        imageUrl,
        screenshotCloudinaryUrl
      );
      if (backendResult.success) {
        backendStatus = `Backend OK! SMS to ${
          backendResult.data.phones?.tenant || "NA"
        }, ${backendResult.data.phones?.owner || "NA"}`;
      } else {
        backendStatus = "Backend failed";
      }

      const finalMsg = backendStatus.includes("OK")
        ? "✅ COMPLETE: Payout + SMS + Invoice + Screenshot + Email to Owner!"
        : "✅ COMPLETE: Invoice + Screenshot + Email! Backend skipped";

      setResultMsg(finalMsg);
      setPaymentConfirmed(true);
    } catch (error) {
      console.error("Frontend error:", error);
      setResultMsg(`Failed: ${error.message}`);
    } finally {
      setProcessing(false);
    }
  };

  // Handle screenshot file selection
  const handleScreenshotUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Allow any image format (jpg, png, heic, webp, etc.)
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file (photo or screenshot of payment).");
      return;
    }

    try {
      setPaymentScreenshot(file);
      const screenshotUrl = await uploadScreenshotToCloudinary(file);
      if (screenshotUrl) {
        console.log("Screenshot ready for owner email:", screenshotUrl);
      } else {
        alert("Failed to upload screenshot. Please try again.");
      }
    } catch (err) {
      console.error("Screenshot upload error:", err);
      alert("Failed to upload screenshot. Please try again.");
    }
  };

  // Send emails
  const sendEmail = async (imageUrl, screenshotUrl) => {
    const baseData = {
      rent,
      deposit,
      platformcharges: platformCharges,
      total: totalAmount,
      invoiceurl: imageUrl,
      screenshoturl: screenshotUrl,
      date: invoiceDate,
      invoicenumber: invoiceNumber,
      propertyname: `${owner.propertyName} PG Property`,
    };

    const tenantEmailData = {
      ...baseData,
      to_email: tenant.email, // changed key
      to_name: tenant.fullName, // changed key
      tenant_name: tenant.fullName,
      tenant_email: tenant.email,
      tenant_phone: tenant.phone,
      owner_name: `${owner.fullName} (Owner)`,
      owner_email: ownerEmail,
      role: "tenant",
    };

    const ownerEmailData = {
      ...baseData,
      to_email: ownerEmail, // changed key
      to_name: `${owner.fullName} (Owner)`, // changed key
      owner_name: `${owner.fullName} (Owner)`,
      owner_email: ownerEmail,
      tenant_name: tenant.fullName,
      tenant_email: tenant.email,
      tenant_phone: tenant.phone,
      role: "owner",
      owner_upi_id: ownerUpiId,
    };

    try {
      const tenantRes = await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TENANT_TEMPLATE_ID,
        tenantEmailData,
        EMAILJS_PUBLIC_KEY
      );
      console.log("Tenant email sent!", tenantRes.status, tenantRes.text);

      const ownerRes = await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_OWNER_TEMPLATE_ID,
        ownerEmailData,
        EMAILJS_PUBLIC_KEY
      );
      console.log(
        "Owner email sent with screenshot!",
        ownerRes.status,
        ownerRes.text
      );
    } catch (err) {
      console.error("EmailJS send error:", err);
      throw new Error("Email sending failed");
    }
  };

  // UPI URL
  const upiPayUrl = ownerUpiId
    ? `upi://pay?pa=${encodeURIComponent(
        ownerUpiId
      )}&am=${totalAmount}&cu=INR&tn=PG Booking ${invoiceNumber}`
    : "";

  const handleViewImageAndGoThankYou = () => {
    if (cachedCloudinaryUrl) {
      window.open(cachedCloudinaryUrl, "_blank");
    }
    navigate("/thank-you");
  };

  // ========== RESPONSIVE UI ==========
  return (
    <div className="min-h-screen bg-slate-100 flex justify-center px-3 sm:px-4 py-4 sm:py-8">
      <div className="w-full max-w-4xl bg-white shadow-2xl rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Top bar */}
        <header className="bg-slate-900 text-slate-50 px-3 sm:px-6 py-3 flex flex-wrap gap-3 items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="px-3 py-1 rounded-lg border border-slate-500 hover:bg-slate-800 text-xs sm:text-sm"
          >
            ← Back
          </button>
          <h1 className="text-base sm:text-xl font-semibold tracking-wide text-center flex-1">
            Payment Invoice
          </h1>
          <div className="flex flex-wrap gap-2 justify-end">
            <button
              onClick={handleDownloadPDF}
              disabled={downloadingPDF}
              className="px-3 sm:px-4 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white text-xs sm:text-sm font-semibold shadow"
            >
              {downloadingPDF ? "Generating..." : "📥 Download PDF"}
            </button>
            {!paymentConfirmed ? (
              <button
                onClick={handleCompleteInvoiceProcess}
                disabled={
                  processing || uploadingScreenshot || !screenshotCloudinaryUrl
                }
                className="px-3 sm:px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-xs sm:text-sm font-semibold shadow"
              >
                {processing
                  ? "⚙️ Processing..."
                  : uploadingScreenshot
                  ? "⏳ Uploading..."
                  : "✅ Send to Owner"}
              </button>
            ) : (
              <span className="text-emerald-400 text-xs sm:text-sm font-medium self-center">
                ✅ Payment Confirmed
              </span>
            )}
          </div>
        </header>

        {/* Invoice body */}
        <main className="px-3 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6 overflow-x-hidden">
          {/* Header info */}
          <section className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 sm:gap-4 border-b border-slate-200 pb-3 sm:pb-4">
            <div>
              <p className="text-10px sm:text-xs uppercase tracking-[0.25em] text-slate-500">
                PG Finder
              </p>
              <h2 className="text-lg sm:text-2xl font-semibold text-slate-800 mt-1">
                Rent Invoice
              </h2>
              <p className="text-11px sm:text-xs text-slate-500 mt-1">
                Your PG Booking Platform • India
              </p>
              <p className="text-11px sm:text-xs text-slate-500">
                {admins.length === 0
                  ? "support@pgfinder.com"
                  : admins.map((a) => `${a.name} (${a.email})`).join(", ")}
                • GST: 123456789
              </p>
            </div>
            <div className="text-11px sm:text-sm text-right space-y-0.5 sm:space-y-1 text-slate-600">
              <p>
                <span className="font-semibold text-slate-800">
                  Invoice No:
                </span>{" "}
                {invoiceNumber}
              </p>
              <p>
                <span className="font-semibold text-slate-800">Date:</span>{" "}
                {invoiceDate}
              </p>
              <p>
                <span className="font-semibold text-slate-800">Time:</span>{" "}
                {formattedTime}
              </p>
            </div>
          </section>

          {/* Details grid */}
          <section className="grid gap-3 sm:gap-4 md:grid-cols-2 border-b border-slate-200 pb-3 sm:pb-4">
            <div className="bg-slate-50 rounded-xl p-3 sm:p-4 border border-slate-200">
              <h3 className="text-sm font-semibold text-slate-800 mb-1.5">
                Tenant Details
              </h3>
              <p className="text-xs sm:text-sm text-slate-700">
                <span className="font-medium">Name:</span> {tenant.fullName}
              </p>
              <p className="text-xs sm:text-sm text-slate-700 break-all">
                <span className="font-medium">Email:</span> {tenant.email}
              </p>
              <p className="text-xs sm:text-sm text-slate-700">
                <span className="font-medium">Phone:</span> {tenant.phone}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 sm:p-4 border border-slate-200">
              <h3 className="text-sm font-semibold text-slate-800 mb-1.5">
                Owner / Property
              </h3>
              <p className="text-xs sm:text-sm text-slate-700">
                <span className="font-medium">Owner Name:</span>{" "}
                {owner.fullName} (Owner)
              </p>
              <p className="text-xs sm:text-sm text-slate-700 break-all">
                <span className="font-medium">Owner Email:</span> {ownerEmail}
              </p>
              <p className="text-xs sm:text-sm text-slate-700">
                <span className="font-medium">Property:</span>{" "}
                {owner.propertyName}
              </p>
              {ownerUpiId && (
                <p className="text-xs sm:text-sm text-emerald-700 font-semibold mt-2 p-2 bg-emerald-50 rounded-lg break-all">
                  UPI ID: <span className="font-mono">{ownerUpiId}</span>
                </p>
              )}
            </div>
          </section>

          {/* Items table */}
          <section className="border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-xs sm:text-sm min-w-[520px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-2 sm:px-3 py-2 text-left font-semibold text-slate-600">
                    Code
                  </th>
                  <th className="px-2 sm:px-3 py-2 text-left font-semibold text-slate-600">
                    Description
                  </th>
                  <th className="px-2 sm:px-3 py-2 text-right font-semibold text-slate-600">
                    Qty
                  </th>
                  <th className="px-2 sm:px-3 py-2 text-right font-semibold text-slate-600">
                    MRP {rupee}
                  </th>
                  <th className="px-2 sm:px-3 py-2 text-right font-semibold text-slate-600">
                    Amount {rupee}
                  </th>
                </tr>
              </thead>
              <tbody>
                {productsDetails.map((p, idx) => (
                  <tr
                    key={idx}
                    className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/60"}
                  >
                    <td className="px-2 sm:px-3 py-2 text-11px sm:text-xs text-slate-700">
                      {p.productCode}
                    </td>
                    <td className="px-2 sm:px-3 py-2 text-11px sm:text-xs text-slate-700">
                      {p.name}
                    </td>
                    <td className="px-2 sm:px-3 py-2 text-11px sm:text-xs text-right text-slate-700">
                      {p.quantity}
                    </td>
                    <td className="px-2 sm:px-3 py-2 text-11px sm:text-xs text-right text-slate-700">
                      {rupee}
                      {p.perproductprice.toLocaleString()}
                    </td>
                    <td className="px-2 sm:px-3 py-2 text-11px sm:text-xs text-right text-slate-700 font-semibold">
                      {rupee}
                      {p.Price.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Payment summary + QR */}
          <section className="grid md:grid-cols-2 gap-4 items-start">
            <div className="space-y-1 text-xs sm:text-sm text-slate-700">
              <h3 className="text-sm font-semibold text-slate-800 mb-1">
                Payment Summary
              </h3>
              <div className="flex justify-between">
                <span>Gross Amount</span>
                <span className="font-medium">
                  {rupee}
                  {subtotal.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>You Save</span>
                <span className="font-medium">
                  {rupee}
                  {discount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-sm sm:text-base mt-1 border-t border-slate-200 pt-2">
                <span className="font-semibold text-slate-900">
                  Total to Pay
                </span>
                <span className="font-semibold text-emerald-600">
                  {rupee}
                  {totalAmount.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center bg-slate-50 rounded-xl border border-slate-200 py-3">
              <p className="text-xs sm:text-sm font-semibold text-slate-800 mb-1 text-center">
                Scan Owner's UPI to Pay
              </p>
              {upiPayUrl && <QRCode value={upiPayUrl} size={120} />}
              <p className="text-11px sm:text-xs text-slate-600 mt-1 break-all text-center px-2">
                UPI ID:{" "}
                <span className="font-mono">{ownerUpiId || "Loading..."}</span>
              </p>
            </div>
          </section>

          {/* Screenshot upload */}
          <section className="mt-4 sm:mt-6 border-t border-slate-200 pt-5 sm:pt-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4 sm:mb-5">
              <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                <svg
                  className="w-6 h-6 text-white fill-current"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM3.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-0.5">
                  Upload Payment Proof
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Upload a screenshot of your UPI payment (Required)
                </p>
              </div>
            </div>

            <div className="max-w-lg mx-auto w-full">
              <div className="relative bg-gradient-to-br from-emerald-50 to-green-50 border-2 border-dashed border-emerald-300 rounded-2xl p-5 sm:p-8 hover:border-emerald-400 hover:shadow-xl transition-all duration-300 hover:scale-[1.01]">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleScreenshotUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={uploadingScreenshot}
                />
                {uploadingScreenshot ? (
                  <div className="flex flex-col items-center gap-3 p-4 sm:p-6">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-emerald-200 border-t-emerald-500 rounded-full animate-spin"></div>
                    <p className="text-sm font-semibold text-emerald-700">
                      Uploading...
                    </p>
                    <p className="text-11px sm:text-xs text-emerald-500">
                      Please wait
                    </p>
                  </div>
                ) : screenshotCloudinaryUrl ? (
                  <div className="flex flex-col items-center gap-3 p-4 sm:p-6">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-emerald-100 border-4 border-emerald-400 rounded-2xl flex items-center justify-center shadow-lg">
                      <svg
                        className="w-7 h-7 sm:w-8 sm:h-8 text-emerald-600 fill-current"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zM3.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-semibold text-emerald-800 bg-emerald-100 px-4 py-1.5 rounded-full inline-block">
                        Uploaded Successfully
                      </p>
                      {paymentScreenshot && (
                        <p className="text-11px sm:text-xs text-slate-600 mt-2 truncate max-w-[220px] mx-auto">
                          {paymentScreenshot.name}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 sm:gap-4 p-4 sm:p-6 text-center">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-slate-100 rounded-2xl border-2 border-dashed border-slate-300 flex items-center justify-center">
                      <svg
                        className="w-8 h-8 sm:w-10 sm:h-10 text-slate-400 fill-none stroke-current"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                          d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm sm:text-lg font-semibold text-slate-800 mb-1">
                        Click to upload
                      </p>
                      <p className="text-11px sm:text-sm text-slate-500">
                        PNG, JPG or WebP • Max 5MB
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {screenshotCloudinaryUrl && !paymentConfirmed && (
              <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-green-50 border border-green-200 rounded-xl">
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 fill-current"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM3.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="text-xs sm:text-sm font-medium text-green-800">
                    Payment proof ready! Click "Send to Owner" to complete
                    booking.
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Terms & conditions */}
          <section className="border-t border-slate-200 pt-3 text-11px sm:text-xs text-slate-600 space-y-1">
            <h3 className="font-semibold text-slate-800 text-xs sm:text-sm">
              Terms & Conditions
            </h3>
            <ul className="list-disc list-inside space-y-0.5">
              <li>Rent once paid will not be refunded.</li>
              <li>
                No changes or adjustments without the original invoice booking
                reference.
              </li>
              <li>
                No guarantee and no refund on rent, deposits, or platform
                charges.
              </li>
              <li>
                Discounted or promotional bookings are non-refundable,
                non-exchangeable, and carry no guarantee.
              </li>
              <li>
                All applicable taxes are included under the composition scheme.
              </li>
              <li>
                Requests for changes or cancellations will not be accepted after
                7 days of booking.
              </li>
              <li>
                All disputes are subject to the local jurisdiction of the
                property location.
              </li>
            </ul>
          </section>

          {/* Footer */}
          <section className="pt-4 border-t border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-800 text-center md:text-left">
                Thank you for choosing PG Finder
              </p>
              <p className="text-xs text-slate-600 text-center md:text-left">
                We look forward to serving you again.
              </p>
            </div>
            {cachedCloudinaryUrl && (
              <div className="flex flex-col sm:flex-row gap-2 justify-center md:justify-end">
                <a
                  href={makeDownloadUrl(
                    cachedCloudinaryUrl,
                    `Invoice-${invoiceNumber}.png`
                  )}
                  className="px-3 sm:px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-11px sm:text-xs font-semibold shadow text-center"
                >
                  📱 Download Invoice Image
                </a>
                <button
                  onClick={handleViewImageAndGoThankYou}
                  className="px-3 sm:px-4 py-1.5 rounded-lg border border-indigo-500 text-indigo-600 hover:bg-indigo-50 text-11px sm:text-xs font-semibold text-center"
                >
                  👁️ View Image & Continue
                </button>
              </div>
            )}
          </section>

          {/* Result message */}
          {resultMsg && (
            <section
              className="mt-1 rounded-xl px-3 py-2 text-center text-xs sm:text-sm"
              style={{
                backgroundColor:
                  resultMsg.includes("COMPLETE") || resultMsg.includes("OK")
                    ? "#ecfdf5"
                    : "#fef2f2",
                color:
                  resultMsg.includes("COMPLETE") || resultMsg.includes("OK")
                    ? "#166534"
                    : "#991b1b",
                border:
                  resultMsg.includes("COMPLETE") || resultMsg.includes("OK")
                    ? "1px solid #bbf7d0"
                    : "1px solid #fecaca",
              }}
            >
              {resultMsg}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default Payment;
