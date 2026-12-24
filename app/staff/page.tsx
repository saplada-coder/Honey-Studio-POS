"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard, Shirt, Boxes, Users, ShoppingBag, Truck, CalendarDays,
  Wallet, BarChart3, UserCog, Menu, X, Search, Plus, Bell, QrCode, Printer,
  ArrowUpRight, ArrowDownRight, TrendingUp, AlertTriangle, CheckCircle2,
  Clock, Package, ChevronRight, Filter, Download, LayoutGrid,
  List, Calendar as CalIcon, Crown, Shield, Tag, Phone,
  MapPin, Eye, Coins, Pencil, Trash2, LogOut, ImagePlus, Loader2, Settings,
  Droplets, Wrench
} from "lucide-react";
import InstallApp from "../install-app";
import CashBook from './cash-book';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList
} from "recharts";
import * as XLSX from "xlsx";
import QRCode from "qrcode";
import RentPriceField from '../rent-price-field';
import RentalLoyaltyManagement from '../rental-loyalty-management';
import RentalCalendar from '../rental-calendar';
import ShopManagement from '../shop-management';
import StockTrash from '../stock-trash';
import ProductSelect from '../product-select';
import {memberName,memberPhone} from '@/lib/member-identity';
import { productMeasurements, rentalPrice, validateRentPrices } from '@/lib/product-details';
import { dashboardTotals, rentalPeriodTotals } from '@/lib/dashboard-totals';
import { accountingSummary, depositDetail, depositSummaryText, expenseBreakdown, isDepositEntry, withDepositPeriod } from '@/lib/accounting-summary';
import {groupRentalCards} from '@/lib/rental-groups';
import { thaiToday } from '@/lib/booking-availability';
import { productSearch } from '@/lib/product-search';
import { rentalReceipt } from '@/lib/rental-receipt';
import DressFinder from '../dress-finder';
import { emptyDressCriteria, matchesDress } from '@/lib/dress-finder';

// ===== ส่งออกไฟล์ Excel จริง (.xlsx) =====
function exportExcel(sheets, filename) {
  const wb = XLSX.utils.book_new();
  sheets.forEach((s) => {
    const ws = XLSX.utils.json_to_sheet(s.rows);
    XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
  });
  XLSX.writeFile(wb, filename);
}

/* ============ THEME ============ */
const C = {
  gold: "#D4AF37", goldSoft: "#E6D49B", goldBg: "#F3E9CC",
  cream: "#F5F1E8", rose: "#D8B4B8", roseBg: "#F4E7E8",
  taupe: "#A8978E", taupeBg: "#ECE6E1", charcoal: "#333333",
  bg: "#FBF9F4", line: "#EAE2D4", green: "#6FA66B", greenBg: "#E6F0E4",
  blue: "#7C93B8", blueBg: "#E6EBF3", red: "#C66B6B", redBg: "#F6E4E4",
};
// แสดงเงินบาท — มีสตางค์ก็โชว์ทศนิยม 2 ตำแหน่ง ถ้าลงตัวก็ไม่ต้องมี .00 ให้รก
// ปัดที่ทศนิยม 2 ก่อนเทียบ กัน float เพี้ยน (เช่น 9982.969999999999 ต้องถือว่าเป็น 9982.97)
const baht = (n) => {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const dec = Number.isInteger(v) ? 0 : 2;
  return "฿" + v.toLocaleString("th-TH", { minimumFractionDigits: dec, maximumFractionDigits: 2 });
};
// ที่อยู่เว็บจริง — ใช้ทำลิงก์ใน QR บนสติกเกอร์ (ต้องเป็นเว็บจริงเสมอ ไม่ใช่ localhost ไม่งั้นสติกเกอร์ที่พิมพ์ไปใช้ไม่ได้)
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://honey-studio-opal.vercel.app";
// ลิงก์หน้าสินค้าสาธารณะ (ไม่ต้องล็อกอิน) — ปลายทางของ QR
const MEMBER_URL = SITE_URL.replace(/\/$/,'')+'/join';
const productUrl = (id) => `${SITE_URL}/p/${encodeURIComponent(id)}`;
const ICONS = { Crown, Shield, UserCog, Users };
const genId = (prefix) => prefix + Math.floor(1000 + Math.random() * 9000);
// วันที่วันนี้แบบไทยย่อ เช่น "16 มิ.ย." (ใช้ตอนกดเพิ่มรายการ — รันใน event handler ปลอดภัยจาก hydration)
const TH_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const TH_WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const thShort = (d) => `${d.getDate()} ${TH_MONTHS[d.getMonth()]}`;
const todayTH = () => thShort(new Date());
// วันที่ในฐานข้อมูลเก็บเป็นข้อความไทย ("16 มิ.ย. 68" บ้าง "16 มิ.ย." บ้าง) จึงเทียบแบบ "มีคำนี้อยู่ในข้อความ"
const sameDayTH = (value, key) => String(value || "").includes(key);
// วันที่ไทยแบบเต็ม ใช้โชว์บนหัวหน้าแดชบอร์ด
const todayFullTH = () => {
  const d = new Date();
  const wd = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"][d.getDay()];
  const mn = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"][d.getMonth()];
  return `วัน${wd}ที่ ${d.getDate()} ${mn} ${d.getFullYear() + 543}`;
};

/* ============ QR CODE (ของจริง สแกนได้ ใช้ไลบรารี qrcode) ============ */
function QR({ value = "HS", size = 120, onData }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(String(value || "HS"), {
      width: 640,                  // ความละเอียดสูงพอสำหรับพิมพ์สติกเกอร์
      margin: 4,
      errorCorrectionLevel: "M",   // ทนรอยเปื้อน/ยับได้ระดับกลาง
      color: { dark: C.charcoal, light: "#FFFFFF" },
    })
      .then((url) => { if (!alive) return; setSrc(url); if (onData) onData(url); })
      .catch((e) => console.error("สร้าง QR ไม่สำเร็จ", e));
    return () => { alive = false; };
  }, [value]);

  if (!src) return <div style={{ width: size, height: size, background: C.cream, borderRadius: 8 }} />;
  return <img src={src} alt={"QR " + value} width={size} height={size} style={{ background: "#fff", borderRadius: 8, padding: 6 }} />;
}

/* ============ พิมพ์ (สติกเกอร์ / ใบเสร็จ) ============ */
// กันอักขระพิเศษไม่ให้ทำ HTML พัง
const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// เปิดหน้าต่างใหม่แล้วสั่งพิมพ์ — ผู้ใช้เลือก "บันทึกเป็น PDF" ในหน้าต่างพิมพ์ได้
function openPrintWindow(title, bodyHtml, extraCss = "") {
  const w = window.open("", "_blank", "width=520,height=700");
  if (!w) { alert("เบราว์เซอร์บล็อกหน้าต่างใหม่ — กรุณาอนุญาต popup ของเว็บนี้แล้วลองอีกครั้ง"); return null; }
  w.document.open();
  w.document.write(
    '<!doctype html><html lang="th"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
    '<style>' +
    '*{box-sizing:border-box}' +
    'body{font-family:"Noto Sans Thai","Sarabun",Tahoma,sans-serif;color:#333;margin:0;padding:16px;}' +
    '.wrap{max-width:340px;margin:0 auto}' +
    '.center{text-align:center}.muted{color:#8b8078}' +
    '.row{display:flex;justify-content:space-between;gap:8px;font-size:13px;margin-bottom:4px}' +
    '.line{border-top:1px solid #EAE2D4;margin:10px 0}' +
    '.box{border:1px solid #EAE2D4;border-radius:10px;padding:14px}' +
    '.big{font-size:18px;font-weight:700}' +
    'img{display:block;margin:0 auto}' +
    '@media print{body{padding:0}@page{margin:8mm}}' +
    extraCss + '</style></head><body onload="window.focus();window.print();">' + bodyHtml + '</body></html>'
  );
  w.document.close();
  return w;
}

const PIE_COLORS = [C.gold, C.rose, C.taupe, C.blue, C.green, C.red];

/* ============ STATUS COLORS ============ */
const statusColor = (s) => ({
  // สถานะชุด
  "พร้อมเช่า": [C.green, C.greenBg], "ถูกจอง": [C.gold, C.goldBg], "กำลังเช่า": [C.blue, C.blueBg],
  "ซัก": [C.blue, C.blueBg], "ซ่อม": [C.red, C.redBg], "ปลดสต็อก": [C.taupe, C.taupeBg],
  "ว่าง": [C.green, C.greenBg], "ถูกเช่า": [C.gold, C.goldBg], // เก่า (เผื่อข้อมูลเดิม)
  // สถานะการเช่า
  "จองแล้ว": [C.rose, C.roseBg], "รับชุดแล้ว": [C.blue, C.blueBg], "คืนแล้ว": [C.green, C.greenBg],
  "เกินกำหนด": [C.red, C.redBg], "รับ/ส่งแล้ว": [C.blue, C.blueBg], "กำลังใช้งาน": [C.blue, C.blueBg],
  // สถานะออเดอร์/จัดส่ง
  "รอชำระ": [C.taupe, C.taupeBg], "เตรียมของ": [C.rose, C.roseBg], "กำลังจัดส่ง": [C.blue, C.blueBg],
  "สำเร็จ": [C.green, C.greenBg], "ส่งสำเร็จ": [C.green, C.greenBg], "รอสร้างเลข": [C.taupe, C.taupeBg],
  // สถานะซัก-ซ่อม
  "รอดำเนินการ": [C.gold, C.goldBg], "กำลังดำเนินการ": [C.gold, C.goldBg], "รอซ่อม": [C.taupe, C.taupeBg], "เสร็จแล้ว": [C.green, C.greenBg],
}[s] || [C.taupe, C.taupeBg]);

const Badge = ({ s }) => {
  const [fg, bg] = statusColor(s);
  return <span className="inline-block px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap" style={{ color: fg, background: bg }}>{s}</span>;
};

/* ============ SHARED UI ============ */
const Card = ({ children, className = "" }) => (
  <div className={"rounded-2xl border " + className} style={{ background: "#fff", borderColor: C.line }}>{children}</div>
);
const PageHead = ({ title, sub, action }) => (
  <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
    <div>
      <h1 className="text-xl md:text-2xl font-bold" style={{ color: C.charcoal, fontFamily: "Georgia, serif" }}>{title}</h1>
      {sub && <p className="text-sm mt-0.5" style={{ color: C.taupe }}>{sub}</p>}
    </div>
    {action}
  </div>
);
const Btn = ({ children, onClick, variant = "solid", icon: Icon, size = "md", type = "button", disabled = false }) => {
  const base = "inline-flex items-center gap-1.5 rounded-xl font-medium transition active:scale-95 " + (size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm");
  const styles = variant === "solid"
    ? { background: C.gold, color: "#fff" }
    : variant === "ghost"
    ? { background: C.cream, color: C.charcoal }
    : variant === "danger"
    ? { background: C.redBg, color: C.red }
    : { background: "#fff", color: C.charcoal, border: "1px solid " + C.line };
  return <button type={type} onClick={onClick} disabled={disabled} className={base + " disabled:opacity-50 disabled:cursor-not-allowed"} style={styles}>{Icon && <Icon size={16} />}{children}</button>;
};

/* ============ MODAL ============ */
function Modal({ children, onClose, title, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,.45)" }} onClick={onClose}>
      <div className={"w-full rounded-2xl overflow-hidden " + (wide ? "max-w-lg" : "max-w-sm")} style={{ background: "#fff" }} onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center px-5 py-4 border-b" style={{ borderColor: C.line }}>
          <span className="font-bold">{title}</span>
          <button onClick={onClose}><X size={20} style={{ color: C.taupe }} /></button>
        </div>
        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/* ============ ช่องอัปโหลดรูป ============ */
function ImageField({ value, onChange }) {
  const [up, setUp] = useState(false);
  const [err, setErr] = useState("");
  async function pick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUp(true); setErr("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) onChange(data.url);
      else setErr(data.error || "อัปโหลดไม่สำเร็จ");
    } catch {
      setErr("อัปโหลดไม่สำเร็จ");
    } finally {
      setUp(false);
    }
  }
  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="w-16 h-16 rounded-xl flex items-center justify-center overflow-hidden shrink-0" style={{ background: C.cream }}>
          {value ? <a href={value} target="_blank" rel="noreferrer" className="w-full h-full"><img src={value} alt="รูปที่แนบ" className="w-full h-full object-cover" /></a> : <Shirt size={24} style={{ color: C.taupe }} />}
        </div>
        <label className="text-xs px-3 py-2 rounded-xl cursor-pointer inline-flex items-center gap-1.5" style={{ background: C.cream, color: C.charcoal }}>
          {up ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
          {up ? "กำลังอัปโหลด..." : value ? "เปลี่ยนรูป" : "อัปโหลดรูป"}
          <input type="file" accept="image/*" onChange={pick} className="hidden" disabled={up} />
        </label>
      </div>
      {err && <div className="text-[11px] mt-1" style={{ color: C.red }}>{err}</div>}
    </div>
  );
}

/* ============ ช่องอัปโหลดหลายรูป (เช่น รูปตำหนิ สูงสุด max รูป) ============ */
// แปลงค่าที่เก็บใน DB (JSON array หรือ string ว่าง) → array ของ URL อย่างปลอดภัย
function parseUrls(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try { const a = JSON.parse(value); return Array.isArray(a) ? a : []; } catch { return []; }
}
function MultiImageField({ value, onChange, max = 10 }) {
  const urls = parseUrls(value);
  const [up, setUp] = useState(false);
  const [err, setErr] = useState("");
  const save = (arr) => onChange(JSON.stringify(arr)); // เก็บเป็น JSON string

  async function pick(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = ""; // เคลียร์เพื่อให้เลือกไฟล์เดิมซ้ำได้
    if (!files.length) return;
    const room = max - urls.length;
    if (room <= 0) { setErr(`อัปโหลดได้สูงสุด ${max} รูป`); return; }
    setUp(true); setErr("");
    const added = [];
    for (const file of files.slice(0, room)) {
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (res.ok) added.push(data.url);
        else setErr(data.error || "อัปโหลดบางรูปไม่สำเร็จ");
      } catch { setErr("อัปโหลดบางรูปไม่สำเร็จ"); }
    }
    if (added.length) save([...urls, ...added]);
    if (files.length > room) setErr(`อัปโหลดได้อีกแค่ ${room} รูป (เกิน ${max} รูป)`);
    setUp(false);
  }
  const remove = (i) => save(urls.filter((_, idx) => idx !== i));

  return (
    <div className="mt-1">
      <div className="flex flex-wrap gap-2">
        {urls.map((u, i) => (
          <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden" style={{ background: C.cream }}>
            <img src={u} alt="" className="w-full h-full object-cover" />
            <button type="button" onClick={() => remove(i)} className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: C.red }}><X size={12} /></button>
          </div>
        ))}
        {urls.length < max && (
          <label className="w-16 h-16 rounded-xl cursor-pointer flex flex-col items-center justify-center gap-1 border border-dashed" style={{ borderColor: C.line, color: C.taupe }}>
            {up ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
            <span className="text-[9px]">{up ? "อัป.." : "เพิ่มรูป"}</span>
            <input type="file" accept="image/*" multiple onChange={pick} className="hidden" disabled={up} />
          </label>
        )}
      </div>
      <div className="text-[11px] mt-1" style={{ color: err ? C.red : C.taupe }}>{err || `${urls.length}/${max} รูป`}</div>
    </div>
  );
}

/* ============ ฟอร์มทั่วไป (เพิ่ม/แก้ไข) ============ */
/* ============ ช่องเลือกลูกค้า (เลือกจากรายชื่อ + เพิ่มใหม่ได้ในตัว) ============ */
function CustomerSelect({ value, onChange, customers = [] }) {
  const [adding, setAdding] = useState(false);
  const [extra, setExtra] = useState([]); // ลูกค้าใหม่ที่เพิ่งเพิ่ม (โชว์ใน dropdown ทันที)
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const names = [...customers.map((c) => c.name), ...extra];

  async function add() {
    if (!name.trim()) { setErr("กรุณากรอกชื่อ"); return; }
    setBusy(true); setErr("");
    try {
      const id = "C" + Math.floor(1000 + Math.random() * 9000);
      const res = await fetch("/api/customers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, name: name.trim(), phone }) });
      const data = await res.json();
      setBusy(false);
      if (!res.ok) { setErr(data.error || "เพิ่มไม่สำเร็จ"); return; }
      setExtra((e) => [...e, data.name]);
      onChange(data.name,data);
      setAdding(false); setName(""); setPhone("");
    } catch { setBusy(false); setErr("เพิ่มไม่สำเร็จ"); }
  }

  if (adding) {
    return (
      <div className="mt-1 p-2.5 rounded-xl space-y-2" style={{ background: C.cream }}>
        <div className="text-xs font-semibold">เพิ่มลูกค้าใหม่</div>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อ-นามสกุล *" className="w-full py-2 px-3 text-sm rounded-lg border outline-none" style={{ borderColor: C.line }} />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="เบอร์โทร (ไม่บังคับ)" className="w-full py-2 px-3 text-sm rounded-lg border outline-none" style={{ borderColor: C.line }} />
        {err && <div className="text-[11px]" style={{ color: C.red }}>{err}</div>}
        <div className="flex gap-2">
          <button type="button" onClick={() => { setAdding(false); setErr(""); }} className="px-3 py-1.5 rounded-lg text-xs" style={{ background: "#fff", border: "1px solid " + C.line }}>ยกเลิก</button>
          <button type="button" onClick={add} disabled={busy} className="flex-1 py-1.5 rounded-lg text-xs font-medium text-white" style={{ background: C.gold }}>{busy ? "กำลังบันทึก..." : "บันทึกลูกค้า"}</button>
        </div>
      </div>
    );
  }
  return (
    <select value={value} onChange={(e) => e.target.value === "__new__" ? setAdding(true) : onChange(e.target.value)}
      className="w-full py-2.5 px-3 mt-1 text-sm rounded-xl border outline-none bg-white" style={{ borderColor: C.line }}>
      <option value="">— เลือกลูกค้า —</option>
      {names.map((n) => <option key={n} value={n}>{n}</option>)}
      <option value="__new__">+ เพิ่มลูกค้าใหม่...</option>
    </select>
  );
}

/* ============ ช่องเลือกจากรายชื่อ + พิมพ์ชื่อใหม่ได้ (ใช้กับ ผู้เบิก/ผู้โอน) ============ */
function ComboField({ value, onChange, options = [], placeholder }) {
  // ถ้าค่าที่มีอยู่ไม่อยู่ในรายชื่อ (เช่น ข้อมูลเก่า) เปิดโหมดพิมพ์เองให้เลย
  // เทียบแบบตัดช่องว่างหัวท้าย กันข้อมูลเก่าที่มีเว้นวรรคติดมาแล้วกลายเป็นช่องพิมพ์แทน dropdown
  const [custom, setCustom] = useState(() => !!value && !options.some((o) => String(o).trim() === String(value).trim()));
  const cls = "w-full py-2.5 px-3 mt-1 text-sm rounded-xl border outline-none";
  if (custom) {
    return (
      <div className="flex gap-2 items-center">
        <input value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder || "พิมพ์ชื่อ"} autoFocus className={cls + " flex-1"} style={{ borderColor: C.line, background: "#fff" }} />
        <button type="button" onClick={() => { setCustom(false); onChange(""); }} className="text-xs px-2.5 py-2 mt-1 rounded-xl whitespace-nowrap" style={{ background: C.cream, color: C.charcoal }}>เลือกจากรายชื่อ</button>
      </div>
    );
  }
  return (
    <select value={value || ""} onChange={(e) => (e.target.value === "__new__" ? (setCustom(true), onChange("")) : onChange(e.target.value))}
      className={cls + " bg-white"} style={{ borderColor: C.line }}>
      <option value="">— ไม่ระบุ —</option>
      {options.map((n) => <option key={n} value={n}>{n}</option>)}
      <option value="__new__">+ พิมพ์ชื่อใหม่...</option>
    </select>
  );
}

function FormModal({ title, fields, initial, onClose, onSubmit, customers = [], products = [] }: any) {
  const [form, setForm] = useState<Record<string, any>>(() => {
    const base = {};
    fields.forEach((f) => { base[f.key] = initial?.[f.key] ?? f.default ?? (f.type === "number" ? 0 : f.type === "check" ? false : ""); });
    return base;
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => setForm((s) => {
    const next={...s,[k]:v};
    if (['advance', 'transferred', 'cashAtShop'].includes(k) && v) {
      for (const source of ['advance', 'transferred', 'cashAtShop']) next[source] = source === k;
    }
    if(k==='importedAustralia'&&v)next.type='ขาย';
    if(['rentalCode','rentalStart','rentalEnd'].includes(k)){
      const product=products.find(p=>p.id===next.rentalCode);
      if(product){
        const days=Math.max(1,(Date.parse(next.rentalEnd)-Date.parse(next.rentalStart))/86400000||1);
        next.rentalFee=rentalPrice(product,days);
        if(k==='rentalCode')next.rentalDeposit=product.rent||0;
      }
    }
    return next;
  });

  async function handle(e) {
    e.preventDefault();
    setSaving(true); setErr("");
    try {
      // ช่องตัวเลขเก็บเป็นข้อความระหว่างพิมพ์ (ลบให้ว่างได้) → แปลงเป็นตัวเลขตอนบันทึก
      const data = { ...form };
      if(Array.isArray(data.additionalItems)&&data.promotion==='bogo'&&data.additionalItems.filter(row=>row.free).length!==1)throw new Error('กรุณาเลือกสินค้าแถม 1 ชิ้นสำหรับโปร 1 แถม 1');
      fields.forEach((f) => { if (f.type === "number") data[f.key] = Number(data[f.key]) || 0; });
      if ('rentPrices' in data) data.rentPrices=validateRentPrices(data.rentPrices);
      await onSubmit(data);
    } catch (e2) {
      setErr(e2?.message || "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง");
      setSaving(false);
    }
  }

  return (
    <Modal onClose={onClose} title={title} wide>
      <form onSubmit={handle} className="space-y-3">
        {fields.filter((f) => !f.showIf || f.showIf(form)).map((f) => f.type === "check" ? (
          // ช่องติ๊ก — กดได้ทั้งแถว (นิ้วโดนง่ายบนมือถือ)
          <label key={f.key} className="flex items-center gap-2.5 p-3 rounded-xl cursor-pointer select-none"
            style={{ background: form[f.key] ? C.goldBg : C.cream, border: "1px solid " + (form[f.key] ? C.gold : C.line) }}>
            <input type="checkbox" checked={!!form[f.key]} onChange={(e) => set(f.key, e.target.checked)} className="w-5 h-5 shrink-0" style={{ accentColor: C.gold }} />
            <span className="text-sm font-medium">{f.label}</span>
            {f.hint && <span className="text-[11px] ml-auto text-right" style={{ color: C.taupe }}>{f.hint}</span>}
          </label>
        ) : (
          <div key={f.key}>
            <label className="text-xs" style={{ color: C.taupe }}>{f.label}{f.required && " *"}</label>
            {f.type === "summary" ? (
              <div className="mt-1 p-3 rounded-xl font-semibold text-sm" style={{background:C.goldBg}}>{f.value(form)}</div>
            ) : f.type === "rentalItems" ? (
              <div className="space-y-3 mt-1">
                {form.promotion==='bogo'&&<p className="text-xs" style={{color:C.taupe}}>เลือกสินค้าแถมคู่กับชุดหลัก ค่าเช่าสินค้าแถม 0 บาท เงินประกันแยกตามสินค้า</p>}
                {(form[f.key]||[]).map((row,index)=><div key={index} className="p-3 border rounded-xl space-y-2" style={{borderColor:C.line}}>
                  <div className="flex justify-between text-xs"><span>รายการเพิ่มเติม {index+1}</span><button type="button" onClick={()=>set(f.key,form[f.key].filter((_,i)=>i!==index))}>ลบรายการ</button></div>
                  <ProductSelect value={row.code} required products={products} title="เลือกสินค้าเพิ่มเติม" onChange={code=>{const p=products.find(p=>p.id===code);set(f.key,form[f.key].map((r,i)=>i===index?{...r,code,fee:p?.rent||0,deposit:p?.rent||0}:r));}} />
                  <fieldset className="space-y-2">
                    <legend className="text-xs mb-1" style={{color:C.taupe}}>ประเภทของรายการ</legend>
                    <div className="flex flex-wrap gap-3 text-sm">
                      <label className="flex items-center gap-2"><input type="radio" name={`${f.key}-${index}-type`} checked={!row.free||form.promotion!=='bogo'} onChange={()=>set(f.key,form[f.key].map((r,i)=>i===index?{...r,free:false}:r))}/>เพิ่มรายการเช่า (คิดค่าเช่า)</label>
                      {form.promotion==='bogo'&&<label className="flex items-center gap-2"><input type="radio" name={`${f.key}-${index}-type`} checked={!!row.free} onChange={()=>set(f.key,form[f.key].map((r,i)=>({...r,free:i===index})))}/>สินค้าแถม (ค่าเช่า 0 บาท)</label>}
                    </div>
                    {form.promotion==='bogo'&&row.free&&<p className="text-xs" style={{color:C.taupe}}>แถมคู่กับ {form.item||'ชุดหลัก'}</p>}
                  </fieldset>
                  <div className="grid grid-cols-2 gap-2">{['fee','deposit'].map(key=><label key={key} className="text-xs">{key==='fee'?'ค่าเช่า (บาท)':'เงินประกัน (บาท)'}<input type="number" min="0" required disabled={key==='fee'&&form.promotion==='bogo'&&row.free} value={key==='fee'&&form.promotion==='bogo'&&row.free?0:row[key]} onChange={e=>set(f.key,form[f.key].map((r,i)=>i===index?{...r,[key]:e.target.value}:r))} className="w-full border rounded-xl p-2 mt-1" style={{borderColor:C.line}}/></label>)}</div>
                </div>)}
                <button type="button" className="w-full border rounded-xl py-2 text-sm" style={{borderColor:C.line,color:C.charcoal}} onClick={()=>set(f.key,[...(form[f.key]||[]),{code:'',fee:0,deposit:0,free:form.promotion==='bogo'&&!(form[f.key]||[]).some(r=>r.free)}])}>+ เพิ่มรายการเช่า{form.promotion==='bogo'?' / สินค้าแถม':''}</button>
              </div>
            ) : f.type === "rentPrices" ? (
              <RentPriceField value={form[f.key]} onChange={v=>set(f.key,v)} rent={form.rent} />
            ) : f.type === "image" ? (
              <div className="mt-1"><ImageField value={form[f.key]} onChange={(v) => set(f.key, v)} /></div>
            ) : f.type === "images" ? (
              <div className="mt-1"><MultiImageField value={form[f.key]} onChange={(v) => set(f.key, v)} max={f.max || 10} /></div>
            ) : f.type === "customer" ? (
              <CustomerSelect value={form[f.key]} onChange={(v,created) => {
                set(f.key,v);
                if('phone' in form){
                  const matches=customers.filter(c=>c.name===v),customer=created||(matches.length===1?matches[0]:null);
                  set('phone',customer?.phone||'');
                  if(v!==form[f.key]&&'userId' in form)set('userId','');
                }
              }} customers={customers} />
            ) : f.type === "combo" ? (
              <ComboField value={form[f.key]} onChange={(v) => set(f.key, v)} options={f.options || []} placeholder={f.placeholder} />
            ) : f.type === "product" ? (
              <ProductSelect value={form[f.key]} required={f.required} products={products} title={f.label}
                onChange={(pid) => {
                  set(f.key, pid);
                  // เลือกสินค้าแล้วเติมช่องอื่นให้อัตโนมัติ (เช่น ชื่อ/ราคา) ตาม f.fill
                  const prod = products.find((p) => p.id === pid);
                  if (prod && f.fill) Object.entries(f.fill).forEach(([k, src]) => set(k, typeof src === "function" ? src(prod) : (prod[src] ?? "")));
                }} />
            ) : f.type === "select" ? (
              <select value={form[f.key]} onChange={(e) => set(f.key, e.target.value)} required={f.required}
                className="w-full py-2.5 px-3 mt-1 text-sm rounded-xl border outline-none bg-white" style={{ borderColor: C.line }}>
                <option value="">— เลือก —</option>
                {(typeof f.options === 'function' ? f.options(form) : f.options).map((o) => <option key={o.value ?? o} value={o.value ?? o} disabled={o.disabled}>{o.label ?? o}</option>)}
              </select>
            ) : (
              <input
                type={f.numericText ? "text" : f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                value={form[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                inputMode={f.numericText ? "numeric" : f.type === "number" ? "decimal" : undefined}
                pattern={f.numericText ? "[0-9]+" : undefined}
                min={f.type === "number" ? 0 : undefined}
                step={f.type === "number" ? "any" : undefined} // ไม่ใส่ = เบราว์เซอร์ไม่ยอมรับสตางค์ (step ปริยาย = 1)
                onFocus={(e) => { if (f.type === "number") e.target.select(); }} // แตะช่องตัวเลขแล้วเลือกทั้งหมด พิมพ์ทับได้เลย
                placeholder={f.placeholder || ""}
                required={f.required}
                disabled={f.readOnly}
                className="w-full py-2.5 px-3 mt-1 text-sm rounded-xl border outline-none" style={{ borderColor: C.line, background: f.readOnly ? C.cream : "#fff" }}
              />
            )}
          </div>
        ))}
        {err && <div className="text-xs px-3 py-2 rounded-lg" style={{ background: C.redBg, color: C.red }}>{err}</div>}
        <div className="flex gap-2 pt-1">
          <Btn variant="outline" onClick={onClose}>ยกเลิก</Btn>
          <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl font-medium text-sm text-white transition active:scale-95" style={{ background: C.gold, opacity: saving ? 0.7 : 1 }}>
            {saving ? "กำลังบันทึก..." : "บันทึก"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ============ ยืนยันการลบ ============ */
function ConfirmDelete({ name, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal onClose={onClose} title="ยืนยันการลบ">
      <p className="text-sm mb-4">ต้องการลบ <b>{name}</b> ใช่ไหม? การลบนี้ย้อนกลับไม่ได้</p>
      <div className="flex gap-2">
        <Btn variant="outline" onClick={onClose}>ยกเลิก</Btn>
        <button onClick={async () => { setBusy(true); await onConfirm(); }} disabled={busy}
          className="flex-1 py-2.5 rounded-xl font-medium text-sm text-white" style={{ background: C.red, opacity: busy ? 0.7 : 1 }}>
          {busy ? "กำลังลบ..." : "ลบ"}
        </button>
      </div>
    </Modal>
  );
}

/* ============ โปรไฟล์ / เปลี่ยนรหัสผ่าน ============ */
function ProfileModal({ me, onClose, onSaved }) {
  const [name, setName] = useState(me?.name || "");
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const inputCls = "w-full py-2.5 px-3 mt-1 text-sm rounded-xl border outline-none";

  async function save(e) {
    e.preventDefault();
    setBusy(true); setErr(""); setMsg("");
    const body: any = { name };
    if (pw) { body.currentPassword = cur; body.newPassword = pw; }
    try {
      const res = await fetch("/api/auth/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      setBusy(false);
      if (!res.ok) { setErr(data.error || "บันทึกไม่สำเร็จ"); return; }
      setMsg("บันทึกเรียบร้อยแล้ว ✓"); setCur(""); setPw("");
      onSaved(data.user);
    } catch {
      setBusy(false); setErr("เกิดข้อผิดพลาด");
    }
  }

  return (
    <Modal onClose={onClose} title="โปรไฟล์ / ตั้งค่า" wide>
      <form onSubmit={save} className="space-y-3">
        <div className="flex items-center gap-3 pb-2">
          <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold" style={{ background: C.gold }}>{(me?.name || "?")[0]}</div>
          <div className="text-xs" style={{ color: C.taupe }}>{me?.email}<br />สิทธิ์: {me?.role}</div>
        </div>
        <div>
          <label className="text-xs" style={{ color: C.taupe }}>ชื่อที่แสดง</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} style={{ borderColor: C.line }} />
        </div>
        <div className="pt-3 border-t" style={{ borderColor: C.line }}>
          <div className="text-xs font-semibold mb-1">เปลี่ยนรหัสผ่าน <span style={{ color: C.taupe }}>(เว้นว่างถ้าไม่เปลี่ยน)</span></div>
          <input type="password" value={cur} onChange={(e) => setCur(e.target.value)} placeholder="รหัสผ่านเดิม" className={inputCls} style={{ borderColor: C.line }} />
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัว)" className={inputCls} style={{ borderColor: C.line }} />
        </div>
        {err && <div className="text-xs px-3 py-2 rounded-lg" style={{ background: C.redBg, color: C.red }}>{err}</div>}
        {msg && <div className="text-xs px-3 py-2 rounded-lg" style={{ background: C.greenBg, color: C.green }}>{msg}</div>}
        <div className="flex gap-2 pt-1">
          <Btn variant="outline" onClick={onClose}>ปิด</Btn>
          <button type="submit" disabled={busy} className="flex-1 py-2.5 rounded-xl font-medium text-sm text-white" style={{ background: C.gold, opacity: busy ? 0.7 : 1 }}>
            {busy ? "กำลังบันทึก..." : "บันทึก"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ============ FIELD CONFIGS ============ */
const PROD_STATUS = ["พร้อมเช่า", "ถูกจอง", "กำลังเช่า", "ซัก", "ซ่อม", "ปลดสต็อก"];
const ORDER_STATUS = ["รอชำระ", "เตรียมของ", "กำลังจัดส่ง", "สำเร็จ"];
const RENTAL_STATUS = ["จองแล้ว", "รับชุดแล้ว", "กำลังเช่า", "คืนแล้ว", "เกินกำหนด"];
const LAUNDRY_STATUS = ["รอดำเนินการ", "กำลังดำเนินการ", "รอซ่อม", "เสร็จแล้ว"];
const CARRIERS = ["Kerry", "Flash", "ไปรษณีย์ไทย", "J&T"];
const AUSTRALIA_CATEGORIES = ["ครีม", "อาหารเสริม", "วิตามิน", "สกินแคร์", "มาสก์หน้า", "อุปกรณ์ดูแลช่องปาก", "ของใช้ส่วนตัว", "ตุ๊กตา/ของเล่น", "อาหารสัตว์เลี้ยง", "ของที่ระลึก", "อื่น ๆ"];

const productFields = (isEdit, cats = []) => [
  { key: "id", label: "รหัสสินค้า", required: true, readOnly: isEdit, placeholder: "เช่น HS-D001" },
  { key: "name", label: "ชื่อสินค้า", required: true },
  { key: "cat", label: "หมวดหมู่", type: "select", required: true, options: cats },
  { key: "type", label: "ประเภท", type: "select", options: ["เช่า", "ขาย", "ทั้งคู่"], required: true, showIf:f=>!f.importedAustralia },
  { key: "size", label: "ไซส์", placeholder: "เช่น S / M / L / Free", showIf:f=>!f.importedAustralia },
  { key: "color", label: "สี", placeholder: "เช่น แดง, ทอง" },
  { key: "chest", label: "อก (นิ้ว)", type: "number", showIf:f=>!f.importedAustralia },
  { key: "waist", label: "เอว (นิ้ว)", type: "number", showIf:f=>!f.importedAustralia },
  { key: "hip", label: "สะโพก (นิ้ว)", type: "number", showIf:f=>!f.importedAustralia },
  { key: "length", label: "ความยาว (นิ้ว)", type: "number", showIf:f=>!f.importedAustralia },
  { key: "rent", label: "ราคาเช่า 1 วัน / มัดจำ (บาท)", type: "number", showIf:f=>!f.importedAustralia },
  { key: "rentPrices", label: "ราคาเช่าตามจำนวนวัน", type: "rentPrices", showIf:f=>!f.importedAustralia },
  { key: "cost", label: "ราคาทุน (บาท)", type: "number", required:true },
  { key: "sell", label: "ราคาขาย (บาท)", type: "number" },
  { key: "stockRent", label: "สต็อกเช่า (ชิ้น)", type: "number", showIf:f=>!f.importedAustralia },
  { key: "stockSell", label: "สต็อกขาย (ชิ้น)", type: "number" },
  { key: "loc", label: "ตำแหน่งเก็บ", placeholder: "เช่น ราว A1" },
  { key: "value", label: "มูลค่าชุด (บาท)", type: "number", showIf:f=>!f.importedAustralia },
  { key: "acquired", label: "วันที่ได้มา", placeholder: "เช่น 16 มิ.ย. 68" },
  { key: "note", label: "หมายเหตุ", placeholder: "รายละเอียดเพิ่มเติม เช่น ตำหนิ/ที่มา" },
  { key: "status", label: "สถานะ", type: "select", options: PROD_STATUS },
  { key: "image", label: "แนบรูปสินค้า / ด้านหน้า", type: "image" },
  { key: "imageBack", label: "รูปด้านหลัง", type: "image" },
  { key: "defects", label: "รูปตำหนิ (สูงสุด 10 รูป)", type: "images" },
];
const australiaProductFields = (isEdit, currentCategory = "") => [
  { key: "id", label: "รหัสสินค้าออสเตรเลีย", required: true, readOnly: isEdit, placeholder: "เช่น AU-001" },
  { key: "name", label: "ชื่อสินค้า", required: true },
  { key: "cat", label: "ประเภทสินค้า / หมวดหมู่", type: "select", required: true, options: [...new Set([...AUSTRALIA_CATEGORIES,...(currentCategory?[currentCategory]:[])])] },
  { key: "packageSize", label: "ขนาด / ปริมาณ", placeholder: "เช่น 50 มล. / 100 กรัม / 60 แคปซูล" },
  { key: "unit", label: "หน่วยนับ", type: "combo", options: ["ชิ้น", "ขวด", "กระปุก", "กล่อง", "ซอง", "หลอด", "แพ็ก"], default: "ชิ้น" },
  { key: "lotNumber", label: "หมายเลขล็อต", placeholder: "เช่น LOT-A001" },
  { key: "manufactureDate", label: "วันที่ผลิต", type: "date" },
  { key: "expiryDate", label: "วันหมดอายุ", type: "date" },
  { key: "minStock", label: "สต็อกขั้นต่ำ", type: "number" },
  { key: "image", label: "แนบรูปสินค้า", type: "image" },
  { key: "imageBack", label: "รูปเพิ่มเติม / ฉลากสินค้า", type: "image" },
  { key: "cost", label: "ราคาทุน (บาท)", type: "number", required: true },
  { key: "sell", label: "ราคาขาย (บาท)", type: "number", required: true },
  { key: "stockSell", label: "จำนวนสินค้า (ตามหน่วยนับ)", type: "number", required: true },
  { key: "loc", label: "ตำแหน่งเก็บสินค้า", placeholder: "เช่น ชั้น A1" },
  { key: "acquired", label: "วันที่รับสินค้า", type: "date" },
  { key: "note", label: "รายละเอียดสินค้า / หมายเหตุ" },
  { key: "status", label: "สถานะสินค้า", type: "select", options: ["ว่าง", "สินค้าหมด", "ปลดสต็อก"] },
];
const customerFields = (isEdit) => [
  { key: "id", label: "รหัสลูกค้า", required: true, readOnly: isEdit, placeholder: "เช่น C001" },
  { key: "name", label: "ชื่อ-นามสกุล", required: true },
  { key: "phone", label: "เบอร์โทร (เพิ่มภายหลังได้)", placeholder: "เว้นว่างได้" },
  { key: "line", label: "LINE ID" },
  { key: "addr", label: "ที่อยู่" },
  { key: "rentalCode", label: "เลือกชุดเช่าให้ลูกค้า (เว้นว่างได้)", type: "product" },
  { key: "rentalStart", label: "วันรับชุด", type: "date", required:true, showIf:f=>!!f.rentalCode },
  { key: "rentalEnd", label: "วันคืนชุด", type: "date", required:true, showIf:f=>!!f.rentalCode },
  { key: "rentalFee", label: "ค่าเช่า (บาท) — เติมตามจำนวนวัน แก้ไขได้", type: "number", showIf:f=>!!f.rentalCode },
  { key: "rentalDiscount", label: "ส่วนลดค่าเช่า (บาท)", type: "number", showIf:f=>!!f.rentalCode },
  { key: "rentalNet", label: "ยอดหลังส่วนลด", type: "summary", showIf:f=>!!f.rentalCode, value:f=>`ค่าเช่าสุทธิ ${baht(Math.max(0,Number(f.rentalFee||0)-Number(f.rentalDiscount||0)))} + เงินประกัน ${baht(Number(f.rentalDeposit||0))} = ${baht(Math.max(0,Number(f.rentalFee||0)-Number(f.rentalDiscount||0))+Number(f.rentalDeposit||0))}` },
  { key: "rentalDeposit", label: "เงินมัดจำ / เงินประกัน (บาท) — แก้ไขได้", type: "number", showIf:f=>!!f.rentalCode },
  { key: "rentalPayment", label: "สถานะชำระเงิน", type: "select", default:'รอชำระ', options:['รอชำระ','ชำระแล้ว'], required:true, showIf:f=>!!f.rentalCode },
  { key: "orders", label: "จำนวนออเดอร์สะสม", type: "number" },
  { key: "spent", label: "ยอดใช้จ่ายสะสม", type: "number" },
];
const orderFields = (isEdit) => [
  { key: "id", label: "เลขที่ออเดอร์", required: true, readOnly: isEdit, placeholder: "เช่น ORD-2401" },
  { key: "cust", label: "ลูกค้า", type: "customer", required: true },
  { key: "code", label: "เลือกสินค้าจากคลัง (ตัดสต็อกขายอัตโนมัติ)", type: "product", fill: { items: "name", total: (p) => p.sell || p.rent || 0 } },
  { key: "items", label: "รายการสินค้า (แก้ไขได้)", required: true },
  { key: "total", label: "ยอดรวม (บาท)", type: "number" },
  { key: "status", label: "สถานะ", type: "select", options: ORDER_STATUS },
  { key: "date", label: "วันที่", placeholder: "เช่น 16 มิ.ย. 68" },
];
const rentalFields = (isEdit) => [
  { key: "id", label: "เลขที่การเช่า", required: true, readOnly: isEdit, placeholder: "เช่น R-501" },
  { key: "cust", label: "ลูกค้า", type: "customer", required: true },
  { key: "paymentStatus", label: "สถานะรับชำระค่าใช้จ่าย", type: "select", options: ["รอชำระ", "ชำระแล้ว"] },
  { key: "paymentMethod", label: "วิธีชำระเงิน", type: "select", options: ["เงินสด", "โอน"] },
  { key: "paymentSlip", label: "แนบรูปใบบิล / สลิปลูกค้า", type: "image" },
  { key: "loyaltyGroup", label: "เลขที่รายการเช่ารวม (กรณีหลายชุด)", placeholder: "ชุดในรายการเดียวกันใช้เลขเดียวกัน เพื่อรับรวม 1 แต้ม" },
  { key: "promotion", label: "โปรโมชั่นที่ใช้", type: "select", options: [{value:"",label:"ไม่ใช้โปรโมชั่น"},{value:"bogo",label:"เช่า 1 แถม 1"},{value:"discount10",label:"ส่วนลดค่าเช่า 10%"},{value:"manual-discount",label:"ส่วนลดจากฟอร์มลูกค้า",disabled:true},{value:"loyalty",label:"ใช้สิทธิ์ 10 แต้ม (ระบบบันทึก)",disabled:true}] },
  { key: "phone", label: "เบอร์โทรลูกค้า", placeholder: "เช่น 081-234-5678" },
  { key: "userId", label: "รหัสสมาชิก (เชื่อมอัตโนมัติเมื่อมีชื่อและเบอร์)", placeholder: "เว้นว่างได้ ระบบสมัคร/เชื่อมสมาชิกให้เมื่อบันทึก" },
  { key: "code", label: "เลือกชุดจากคลัง (ตัดสต็อกอัตโนมัติ + เติมชื่อ/ค่าเช่าให้)", type: "product", fill: { item: "name", fee: (p) => p.rent || 0, deposit: (p)=>p.rent||0 } },
  { key: "item", label: "รายการที่เช่า (แก้ไขได้)", required: true },
  ...(!isEdit ? [{key:"additionalItems",label:"สินค้าเพิ่มเติม / สินค้าที่คู่กับโปร 1 แถม 1",type:"rentalItems",default:[]}] : []),
  { key: "start", label: "วันรับ", type: isEdit ? "text" : "date", required: !isEdit, placeholder: "YYYY-MM-DD" },
  { key: "end", label: "วันคืน", type: isEdit ? "text" : "date", required: !isEdit, placeholder: "YYYY-MM-DD" },
  { key: "fee", label: "ค่าเช่าสุทธิ (บาท)", type: "number", numericText:true, required:true },
  { key: "discount", label: "ส่วนลดที่บันทึกจากฟอร์มลูกค้า (บาท)", type: "number", readOnly:true },
  { key: "deposit", label: "เงินมัดจำ / เงินประกัน (บาท) — แก้ไขได้", type: "number" },
  { key: "fine", label: "ค่าปรับล่าช้า (บาท)", type: "number" },
  { key: "damage", label: "ค่าเสียหาย/ค่าซ่อม (บาท)", type: "number" },
  { key: "status", label: "สถานะ", type: "select", options: RENTAL_STATUS },
  { key: "inspector", label: "ผู้ตรวจรับ-คืน", placeholder: "ชื่อพนักงานที่ตรวจ" },
  { key: "condition", label: "สภาพชุดหลังคืน", placeholder: "เช่น สมบูรณ์ / มีรอยเปื้อน / ชำรุด" },
  { key: "photoBefore", label: "รูปก่อนส่งมอบ", type: "image" },
  { key: "photoAfter", label: "รูปหลังรับคืน", type: "image" },
];
const laundryFields = (isEdit) => [
  { key: "id", label: "รหัสรายการ", required: true, readOnly: isEdit, placeholder: "เช่น LR-001" },
  { key: "date", label: "วันที่", placeholder: "เช่น 16 มิ.ย." },
  { key: "code", label: "เลือกชุดจากคลัง", type: "product" },
  { key: "item", label: "รายการ", required: true, placeholder: "เช่น ซักแห้งชุดราตรี / ซ่อมซิปข้าง" },
  { key: "type", label: "ประเภท", type: "select", options: ["ซัก", "ซ่อม"], required: true },
  { key: "cost", label: "ค่าใช้จ่าย (บาท)", type: "number" },
  { key: "owner", label: "ผู้รับผิดชอบ/ร้าน", placeholder: "เช่น ร้านซักพี่หมี" },
  { key: "status", label: "สถานะ", type: "select", options: LAUNDRY_STATUS },
];
// หมวดบัญชีมาตรฐาน — เลือกได้เลยไม่ต้องพิมพ์ (หมวดที่เคยกรอกไว้จะโผล่ต่อท้ายให้อัตโนมัติ)
const TXN_CATS = [
  "รายรับ-เช่า", "รายรับ-ขาย", "รายรับ-อื่นๆ",
  "ค่าเช่าที่", "ค่าน้ำ-ไฟ-เน็ต", "ค่าโทรศัพท์", "ค่าจ้าง", "ค่าขนส่ง", "ค่าเดินทาง",
  "ของใช้สำนักงาน", "อุปกรณ์ร้าน", "ต้นทุนสินค้า", "ค่าดูแลสินค้า", "ค่าเซ้งร้าน", "รายจ่าย-อื่นๆ",
];
// แยกบัญชีรับจ่าย 2 เล่ม — ค่า book ใน DB: "thai-aus" = สินค้าไทย-ออส · อย่างอื่น ("" ข้อมูลเดิม / "honey") = Honey Studio
// รายการเช่าอัตโนมัติไม่มี book → อยู่ Honey Studio เสมอ
const ACCOUNT_BOOKS = [
  { value: "honey", label: "Honey Studio", sub: "ร้านเช่าชุด" },
  { value: "thai-aus", label: "สินค้าไทย-ออส", sub: "สินค้านำเข้า ไทย–ออสเตรเลีย" },
];
const bookOf = (t) => (t && t.book === "thai-aus" ? "thai-aus" : "honey");
const bookLabel = (v) => ACCOUNT_BOOKS.find((b) => b.value === v)?.label || "Honey Studio";
const bookField = { key: "book", label: "บัญชี", type: "select", required: true, options: ACCOUNT_BOOKS.map(({ value, label }) => ({ value, label })) };

const txnFields = (isEdit, names = [], cats = TXN_CATS) => [
  bookField,
  { key: "id", label: "รหัสรายการ", required: true, readOnly: isEdit, placeholder: "เช่น T-9001" },
  { key: "date", label: "วันที่", placeholder: "เช่น 16 มิ.ย. 69" },
  { key: "type", label: "ประเภท", type: "select", options: [{ value: "in", label: "รายรับ" }, { value: "out", label: "รายจ่าย" }], required: true },
  { key: "desc", label: "รายละเอียด", required: true },
  { key: "cat", label: "หมวด", type: "combo", options: cats, placeholder: "พิมพ์หมวดใหม่" },
  { key: "amt", label: "จำนวนเงิน (บาท) — ใส่สตางค์ได้ เช่น 1250.75", type: "number", required: true },
  { key: "payer", label: "ผู้เบิก (พนักงานที่รับเงินไปซื้อ)", type: "combo", options: names, placeholder: "พิมพ์ชื่อใหม่" },
  { key: "sender", label: "ผู้โอนเงิน", type: "combo", options: names, placeholder: "พิมพ์ชื่อใหม่" },
  { key: "payee", label: "ชื่อบัญชี/ร้านที่รับเงิน", placeholder: "เช่น ดวงแข เติมประยูร" },
  { key: "account", label: "เลขบัญชี / พร้อมเพย์ (ปลายทาง)", placeholder: "เช่น พร้อมเพย์ 064-792-0841" },
  // ===== จ่ายด้วยเงินก้อนไหน =====
  // สำรองจ่าย = พนักงานควักเงินตัวเอง → บริษัทต้องโอนคืน (ไปโผล่ในยอด "คงเหลือต้องจ่ายคืน")
  // เงินส่วนกลาง = เงินกองกลางของร้าน → จบในตัว ไม่ต้องคืนใคร
  { key: "cashAtShop", label: "เงินสดที่ร้าน", type: "check", hint: "รับหรือจ่ายด้วยเงินสดของร้าน · ไม่ต้องโอนคืนพนักงาน" },
  { key: "advance", label: "สำรองจ่าย — ใช้เงินส่วนบุคคล", type: "check", hint: "พนักงานออกเงินตัวเองไปก่อน · บริษัทต้องโอนคืน" },
  // ติ๊กแล้วถึงจะโผล่ช่องแนบรูป (กันฟอร์มรก)
  { key: "slipsAdvance", label: "แนบบิล/สลิป — รายการที่ใช้เงินส่วนบุคคล (สูงสุด 5 รูป)", type: "images", max: 5, showIf: (f) => !!f.advance },
  { key: "transferred", label: "โอนเรียบร้อย — ใช้เงินส่วนกลางบริษัท", type: "check", hint: "จ่ายจากเงินกองกลางของร้าน · ไม่ต้องโอนคืนใคร" },
  { key: "slipsTransfer", label: "แนบบิล/สลิป — รายการที่ใช้เงินส่วนกลาง (สูงสุด 5 รูป)", type: "images", max: 5, showIf: (f) => !!f.transferred },
  // ช่องแนบรูปแบบเดิม — เอาออกจากฟอร์มแล้ว แต่ยังโผล่ให้แก้ได้ถ้ารายการนั้นมีรูปเก่าค้างอยู่
  { key: "slips", label: "รูปบิล/สลิปที่แนบไว้เดิม (ลบได้)", type: "images", max: 5, showIf: (f) => parseUrls(f.slips).length > 0 },
];
const shipFields = (isEdit) => [
  { key: "id", label: "รหัสใบส่ง", required: true, readOnly: isEdit, placeholder: "เช่น SH-301" },
  { key: "order", label: "เลขที่ออเดอร์", required: true },
  { key: "cust", label: "ชื่อลูกค้า", required: true },
  { key: "carrier", label: "ขนส่ง", type: "select", options: CARRIERS },
];
const userFields = (isEdit) => [
  { key: "name", label: "ชื่อ-นามสกุล", required: true },
  { key: "phone", label: "เบอร์สมาชิก (เฉพาะลูกค้า)", placeholder: "ผูกเบอร์กับบัญชีเดิมเพื่อเก็บรายการเช่าและแต้มเดิม" },
  { key: "email", label: "อีเมล (ใช้ล็อกอิน)", required: !isEdit, readOnly: isEdit, placeholder: "name@studio.co" },
  { key: "password", label: isEdit ? "รหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)" : "รหัสผ่าน (อย่างน้อย 6 ตัว)", required: !isEdit },
  { key: "role", label: "บทบาท", type: "select", required: true, options: ["เจ้าของ", "ผู้ดูแลระบบ", "พนักงานขาย", "ลูกค้า"] },
];

/* ============ NAV CONFIG ============ */
const NAV = [
  { id: "dash", label: "แดชบอร์ด", icon: LayoutDashboard },
  { id: "products", label: "สต็อกสินค้า", icon: Shirt, children: [
    { id: "products-rent", label: "สินค้าเช่า" },
    { id: "products-sell", label: "สินค้าขาย" },
  ] },
  // สินค้าขายนำเข้าจากออสเตรเลีย — แยกเมนูเอง ไม่รวมกับสต็อกชุด
  { id: "australia", label: "สินค้านำเข้าจากออสเตรเลีย", short: "สินค้าออส", icon: ShoppingBag },
  { id: "customers", label: "ลูกค้า", icon: Users },
  { id: "trash", label: "ถังขยะ / รูปที่กู้คืน", icon: Trash2 },
  { id: "orders", label: "รายการเช่า", icon: CalendarDays },
  { id: "online", label: "หน้าลูกค้า / จองออนไลน์", icon: CalendarDays },
  { id: "laundry", label: "ซัก-ซ่อม", icon: Droplets },
  { id: "accounting", label: "บัญชีรับจ่าย", icon: Wallet },
  { id: "reports", label: "รายงาน", icon: BarChart3 },
  { id: "userman", label: "จัดการผู้ใช้", icon: UserCog },
];

// ===== สิทธิ์: บทบาทไหนเห็นเมนูอะไรบ้าง =====
const ALL_PAGES = NAV.map((n) => n.id);
const ROLE_PAGES = {
  "เจ้าของ": ALL_PAGES,
  "ผู้ดูแลระบบ": ALL_PAGES, // เหมือนเจ้าของ (ต่างแค่ลบบัญชีเจ้าของไม่ได้)
  "พนักงานขาย": ["dash", "products", "australia", "customers", "orders", "online", "laundry", "trash"],
  "ลูกค้า": ["dash", "orders"],
};
const pagesForRole = (role) => ROLE_PAGES[role] || ["dash"]; // บทบาทไม่รู้จัก = เห็นแค่แดชบอร์ด
// หน้าย่อย products-rent / products-sell ถือเป็นหน้า products หลัก
const baseOf = (pg) => (pg && pg.startsWith("products") ? "products" : pg);

/* ============ MAIN APP ============ */
export default function App() {
  const [page, setPage] = useState("dash");
  const [mobile, setMobile] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false); // เมนูย่อยสินค้า เปิด/ปิด
  const [autoAdd, setAutoAdd] = useState<false | "add" | "sell">(false); // ปุ่มลัดในเมนู: "add" = เปิดฟอร์มเพิ่มสินค้าออส · "sell" = เปิดหน้าต่างเลือกสินค้าเพื่อขายออก
  const [loading, setLoading] = useState(true);

  const [me, setMe] = useState(null);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [laundry, setLaundry] = useState([]);
  const [txns, setTxns] = useState([]);
  const [repays, setRepays] = useState([]); // การโอนคืนเงินสำรองจ่าย
  const [shipments, setShipments] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);

  const [qrItem, setQrItem] = useState(null);
  const [qrPng, setQrPng] = useState(""); // รูป QR (PNG data URL) ไว้ดาวน์โหลด/พิมพ์สติกเกอร์
  const [labelWidth, setLabelWidth] = useState(50);
  const [labelHeight, setLabelHeight] = useState(70);
  const [receipt, setReceipt] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [appQrOpen,setAppQrOpen]=useState(false);
  const [appQrPng,setAppQrPng]=useState('');

  // ดึง JSON แบบปลอดภัย — ถ้าเข้าไม่ได้ (เช่น 403 ตามสิทธิ์) คืนค่า fallback
  async function getJSON(url, fallback) {
    try {
      const r = await fetch(url);
      if (!r.ok) return fallback;
      const d = await r.json();
      return Array.isArray(d) || typeof d === "object" ? d : fallback;
    } catch {
      return fallback;
    }
  }

  async function loadAll() {
    try {
      const [mr, p, c, o, r, l, t, s, u, cat, rp] = await Promise.all([
        getJSON("/api/auth/me", { user: null }),
        getJSON("/api/products", []),
        getJSON("/api/customers", []),
        getJSON("/api/orders", []),
        getJSON("/api/rentals", []),
        getJSON("/api/laundry", []),
        getJSON("/api/transactions", []),
        getJSON("/api/shipments", []),
        getJSON("/api/users", []),
        getJSON("/api/categories", []),
        getJSON("/api/advance-repayments", []),
      ]);
      setMe(mr.user);
      setProducts(p); setCustomers(c); setOrders(o); setRentals(r); setLaundry(l);
      setTxns(t); setShipments(s); setUsers(u); setCategories(cat); setRepays(rp);
    } catch (e) {
      console.error("โหลดข้อมูลไม่สำเร็จ", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const f = () => setMobile(window.innerWidth < 768);
    f(); window.addEventListener("resize", f);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@300;400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap";
    document.head.appendChild(link);
    const st = document.createElement("style");
    st.textContent = `[style*="Georgia"]{font-family:'Playfair Display','Noto Sans Thai',Georgia,serif !important;letter-spacing:.005em;}`;
    document.head.appendChild(st);
    loadAll();
    return () => window.removeEventListener("resize", f);
  }, []);

  const go = (id) => { setPage(id); setMoreOpen(false); window.scrollTo(0, 0); };

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  // ===== ตัวช่วย CRUD (บันทึกลงฐานข้อมูล แล้วโหลดใหม่) =====
  async function saveEntity(endpoint, data, id) {
    const url = id ? `/api/${endpoint}/${id}` : `/api/${endpoint}`;
    const method = id ? "PATCH" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "บันทึกไม่สำเร็จ");
    }
    await loadAll();
  }
  async function deleteEntity(endpoint, id) {
    const res = await fetch(`/api/${endpoint}/${id}`, { method: "DELETE" });
    if (!res.ok) {
      // เดิมไม่เช็คผลลัพธ์ → ลบไม่สำเร็จ (เช่น 403 ไม่มีสิทธิ์) แล้วหน้าจอเงียบ
      const err = await res.json().catch(() => ({}));
      alert(err.error || (res.status === 403 ? "ไม่มีสิทธิ์ลบรายการนี้" : "ลบไม่สำเร็จ"));
      return false;
    }
    await loadAll();
    return true;
  }

  // mutation เดิม (ปุ่มลัด)
  // ปรับสต็อกแยกคลัง (field = "stockRent" หรือ "stockSell")
  const adjustStock = async (id, field, delta) => {
    const cur = products.find((x) => x.id === id);
    if (!cur) return;
    const val = Math.max(0, (cur[field] || 0) + delta);
    setProducts((p) => p.map((x) => (x.id === id ? { ...x, [field]: val } : x)));
    await fetch(`/api/products/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [field]: val }) });
  };
  const advanceRental = async (id) => {
    const order = ["จองแล้ว", "รับชุดแล้ว", "กำลังเช่า", "คืนแล้ว"];
    const cur = rentals.find((x) => x.id === id);
    if (!cur) return;
    const i = order.indexOf(cur.status);
    if (i < 0 || i >= order.length - 1) return;
    const status = order[i + 1];
    setRentals((r) => r.map((x) => (x.id === id ? { ...x, status } : x)));
    await fetch(`/api/rentals/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
  };
  const makeTrack = async (id) => {
    const track = "TH" + Math.floor(Math.random() * 900000000 + 100000000);
    const status = "กำลังจัดส่ง";
    setShipments((s) => s.map((x) => (x.id === id ? { ...x, track, status } : x)));
    await fetch(`/api/shipments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ track, status }) });
  };

  // ===== QR: ดาวน์โหลดรูป / พิมพ์สติกเกอร์ =====
  // เคลียร์รูปเก่าเมื่อเปิดสินค้าชิ้นใหม่ กันดาวน์โหลดรูปของชิ้นก่อนหน้า
  useEffect(() => { setQrPng(""); }, [qrItem?.id]);

  const downloadQR = async () => {
    if (!qrItem || !qrPng) return;
    const productId = qrItem.id;
    try {
      const qrCanvas = document.createElement("canvas");
      await QRCode.toCanvas(qrCanvas, productUrl(productId), {
        width: 640, margin: 4, errorCorrectionLevel: "M",
        color: { dark: C.charcoal, light: "#FFFFFF" },
      });
      const canvas = document.createElement("canvas");
      canvas.width = qrCanvas.width;
      canvas.height = qrCanvas.height + 100;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("ไม่สามารถสร้างภาพ QR ได้");
      context.fillStyle = "#FFFFFF";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(qrCanvas, 0, 0);
      context.fillStyle = C.charcoal;
      context.font = "36px monospace";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(productId, canvas.width / 2, qrCanvas.height + 35, canvas.width - 64);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `QR-${productId}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (error) {
      console.error("ดาวน์โหลด QR ไม่สำเร็จ", error);
      alert("ดาวน์โหลด QR ไม่สำเร็จ กรุณาลองอีกครั้ง");
    }
  };

  const printQrOnly = () => {
    if (!qrItem || !qrPng) return;
    const url = `/api/products/${encodeURIComponent(qrItem.id)}/qr-label?width=${labelWidth}&height=${labelHeight}`;
    const tab = window.open(url, "_blank");
    if (!tab) window.location.assign(url);
  };

  // ===== สิทธิ์ตามบทบาท =====
  const role = me?.role || "";
  const allowed = pagesForRole(role);
  const navItems = NAV.filter((n) => allowed.includes(n.id));
  const canEdit = role !== "ลูกค้า"; // ลูกค้า = อ่านอย่างเดียว

  // ถ้าหน้าปัจจุบันไม่อยู่ในสิทธิ์ ให้กลับไปหน้าแรกที่เข้าได้
  useEffect(() => {
    if (me && !allowed.includes(baseOf(page))) setPage(allowed[0] || "dash");
  }, [me, page, allowed]);

  const ctx = {
    products, customers, orders, rentals, laundry, txns, repays, shipments, users, categories,
    adjustStock, advanceRental, makeTrack, setQrItem, setReceipt, mobile,
    saveEntity, deleteEntity, loadAll, me, role, canEdit,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3" style={{ background: C.bg, color: C.taupe, fontFamily: "'Noto Sans Thai', sans-serif" }}>
        <img src="/logo.png" alt="HONEY STUDIO" className="w-24 h-24 object-contain animate-pulse" />
        <div className="text-sm">กำลังโหลดข้อมูลจากฐานข้อมูล...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex" style={{ background: C.bg, fontFamily: "'Noto Sans Thai', -apple-system, 'Segoe UI', sans-serif", color: C.charcoal }}>
      {!mobile && (
        <aside className="w-64 shrink-0 border-r flex flex-col sticky top-0 h-screen" style={{ background: "#fff", borderColor: C.line }}>
          <Brand />
          <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
            {navItems.map(n => (
              <div key={n.id}>
                {n.children ? (
                  <button onClick={() => setProductsOpen(o => !o)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition"
                    style={{ background: baseOf(page) === n.id ? C.goldBg : "transparent", color: baseOf(page) === n.id ? "#8a6d1f" : C.charcoal }}>
                    <n.icon size={18} style={{ color: baseOf(page) === n.id ? C.gold : C.taupe }} />
                    {n.label}
                    <ChevronRight size={15} className="ml-auto" style={{ color: C.taupe, transform: productsOpen ? "rotate(90deg)" : "none", transition: "transform .15s" }} />
                  </button>
                ) : (
                  <NavItem n={n} active={page === n.id} onClick={() => go(n.id)} />
                )}
                {n.children && productsOpen && n.children.map(ch => (
                  <button key={ch.id} onClick={() => go(ch.id)} className="w-full flex items-center gap-2 pl-11 pr-3 py-2 rounded-xl text-left text-sm transition"
                    style={{ background: page === ch.id ? C.goldBg : "transparent", color: page === ch.id ? "#8a6d1f" : C.taupe }}>
                    <span className="w-1.5 h-1.5 shrink-0 rounded-full" style={{ background: page === ch.id ? C.gold : C.line }} /><span className="min-w-0">{ch.label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="p-3 border-t" style={{ borderColor: C.line }}>
            <div className="flex items-center gap-2 p-2 rounded-xl mb-2" style={{ background: C.cream }}>
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold" style={{ background: C.gold }}>{(me?.name || "H")[0]}</div>
              <div className="leading-tight min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">{me?.name || "ผู้ใช้"}</div>
                <div className="text-xs" style={{ color: C.taupe }}>{me?.role || ""}</div>
              </div>
              <button onClick={() => setProfileOpen(true)} title="โปรไฟล์ / ตั้งค่า" className="p-1.5 rounded-lg" style={{ background: "#fff" }}><Settings size={15} style={{ color: C.taupe }} /></button>
            </div>
            <div className="mb-2"><InstallApp compact /></div>
            <button onClick={()=>setAppQrOpen(true)} className="w-full py-2 mb-2 rounded-xl text-sm font-medium" style={{background:C.goldBg,color:C.charcoal}}>QR เข้าสู่แอพสำหรับลูกค้า</button>
            <button onClick={logout} className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-medium" style={{ background: C.redBg, color: C.red }}>
              <LogOut size={15} />ออกจากระบบ
            </button>
          </div>
        </aside>
      )}

      <div className="flex-1 flex flex-col min-w-0" style={mobile ? { paddingLeft: 64 } : undefined}>
        {mobile && (
          <header className="sticky top-0 z-20 flex items-center justify-between px-4 h-14 border-b" style={{ background: "#fff", borderColor: C.line }}>
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="HONEY STUDIO" className="w-9 h-9 object-contain" />
              <span className="font-bold text-sm" style={{ fontFamily: "Georgia,serif", letterSpacing: 1 }}>HONEY STUDIO</span>
            </div>
            <button className="relative"><Bell size={20} style={{ color: C.taupe }} /><span className="absolute -top-1 -right-1 w-2 h-2 rounded-full" style={{ background: C.red }} /></button>
          </header>
        )}

        <main className="flex-1 px-3 md:px-7 py-5 md:py-7 pb-8 md:pb-7 max-w-7xl w-full mx-auto">
          {page === "dash" && <Dashboard {...ctx} go={go} />}
          {baseOf(page) === "products" && <Products key={page} {...ctx} mode={page === "products-rent" ? "rent" : page === "products-sell" ? "sell" : "all"} />}
          {page === "australia" && <Products key={page} {...ctx} mode="australia" autoAdd={autoAdd} onAutoAddDone={() => setAutoAdd(false)} />}
          {page === "customers" && <Customers {...ctx} />}
          {page === "trash" && <StockTrash products={products} onChange={loadAll}/>}
          {page === "orders" && <Orders {...ctx} />}
          {page === "online" && <ShopManagement role={role}/>}
          {page === "laundry" && <Laundry {...ctx} />}
          {page === "accounting" && <Accounting {...ctx} />}
          {page === "reports" && <Reports {...ctx} />}
          {page === "userman" && <UserMan {...ctx} />}
        </main>

        {/* มือถือ: แถบเมนูแนวตั้งชิดซ้าย (เดิมอยู่ด้านล่าง) */}
        {mobile && (
          <nav className="fixed top-0 bottom-0 left-0 z-30 w-16 border-r flex flex-col items-stretch pt-16 pb-3 gap-1 overflow-y-auto" style={{ background: "#fff", borderColor: C.line }}>
            {navItems.slice(0, 4).map(n => {
              const on = baseOf(page) === n.id;
              return (
                <button key={n.id} onClick={() => go(n.id)} className="flex flex-col items-center gap-1 py-2.5 px-1 mx-1 rounded-xl" style={{ color: on ? C.gold : C.taupe, background: on ? C.goldBg : "transparent" }}>
                  <n.icon size={20} /><span className="text-[10px] leading-tight text-center">{n.short || n.label}</span>
                </button>
              );
            })}
            <button onClick={() => setMoreOpen(true)} className="flex flex-col items-center gap-1 py-2.5 px-1 mx-1 rounded-xl" style={{ color: C.taupe }}>
              <Menu size={20} /><span className="text-[10px] leading-tight text-center">เพิ่มเติม</span>
            </button>
          </nav>
        )}

        {mobile && moreOpen && (
          <div className="fixed inset-0 z-40 flex items-end" style={{ background: "rgba(0,0,0,.4)" }} onClick={() => setMoreOpen(false)}>
            <div className="w-full rounded-t-3xl p-5 pb-8 max-h-[90vh] overflow-y-auto" style={{ background: "#fff" }} onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-3">
                <span className="font-bold">เมนูทั้งหมด</span>
                <button onClick={() => setMoreOpen(false)}><X size={22} /></button>
              </div>
              {/* แยกเมนูเป็นหมวด ให้หาง่าย */}
              {(() => {
                const flat = navItems.flatMap(n => n.children ? [n, ...n.children.map(ch => ({ id: ch.id, label: ch.label, icon: n.icon }))] : [n]);
                const byId = Object.fromEntries(flat.map(n => [n.id, n]));
                // ปุ่มลัดเพิ่มสินค้าขาย (โผล่เฉพาะคนที่เข้าหน้าสินค้าออสได้)
                if (byId["australia"]) {
                  byId["australia-add"] = { id: "australia-add", label: "เพิ่มสินค้าขาย", icon: Plus, run: () => { setAutoAdd("add"); go("australia"); } };
                  byId["australia-sell"] = { id: "australia-sell", label: "ขายออก", icon: Coins, run: () => { setAutoAdd("sell"); go("australia"); } };
                }
                const sections = [
                  ["ภาพรวม", ["dash", "reports"]],
                  ["สินค้า (ชุด)", ["products", "products-rent", "products-sell", "trash"]],
                  ["สินค้าขาย (นำเข้า)", ["australia", "australia-add", "australia-sell"]],
                  ["ลูกค้า / การเช่า", ["customers", "orders", "online", "laundry"]],
                  ["การเงิน", ["accounting"]],
                  ["ระบบ", ["userman"]],
                ];
                return sections.map(([title, ids]) => {
                  const items = ids.map(id => byId[id]).filter(Boolean);
                  if (!items.length) return null;
                  return (
                    <section key={title} className="mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-bold" style={{ color: "#8a6d1f" }}>{title}</span>
                        <span className="flex-1 h-px" style={{ background: C.line }} />
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        {items.map(n => (
                          <button key={n.id} onClick={() => n.run ? n.run() : go(n.id)} className="flex flex-col items-center gap-1.5 p-3 rounded-2xl" style={{ background: page === n.id ? C.goldBg : C.cream }}>
                            <n.icon size={22} style={{ color: page === n.id ? C.gold : C.charcoal }} />
                            <span className="text-[11px] text-center leading-tight" style={{ color: C.charcoal }}>{n.label}</span>
                          </button>
                        ))}
                      </div>
                    </section>
                  );
                });
              })()}
              <div className="flex items-center gap-2 mb-2 mt-1">
                <span className="text-xs font-bold" style={{ color: "#8a6d1f" }}>แอป / บัญชีผู้ใช้</span>
                <span className="flex-1 h-px" style={{ background: C.line }} />
              </div>
              <div><InstallApp /></div>
              <button onClick={()=>{setMoreOpen(false);setAppQrOpen(true);}} className="w-full py-2.5 mt-2 rounded-xl text-sm font-medium" style={{background:C.goldBg,color:C.charcoal}}>QR เข้าสู่แอพสำหรับลูกค้า</button>
              <button onClick={() => { setMoreOpen(false); setProfileOpen(true); }} className="w-full flex items-center justify-center gap-1.5 py-2.5 mt-2 rounded-xl text-sm font-medium" style={{ background: C.cream, color: C.charcoal }}>
                <Settings size={15} />โปรไฟล์ / เปลี่ยนรหัสผ่าน
              </button>
              <button onClick={logout} className="w-full flex items-center justify-center gap-1.5 py-2.5 mt-2 rounded-xl text-sm font-medium" style={{ background: C.redBg, color: C.red }}>
                <LogOut size={15} />ออกจากระบบ ({me?.name})
              </button>
            </div>
          </div>
        )}
      </div>

      {appQrOpen&&<Modal title="QR เข้าสู่แอพสำหรับลูกค้า" onClose={()=>setAppQrOpen(false)}>
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="font-bold">HONEY STUDIO</div>
          <QR value={MEMBER_URL} size={220} onData={setAppQrPng}/>
          <p className="text-sm">ลูกค้าหน้าร้าน: สแกนสมัครสมาชิก / เข้าสู่ระบบ เพื่อสะสมแต้มและรับแจ้งเตือน<br/>ติดตั้งแอพจากปุ่ม “ติดตั้งแอป” ได้</p>
          <a href={MEMBER_URL} target="_blank" rel="noreferrer" className="underline text-xs break-all">{MEMBER_URL}</a>
          <div className="flex gap-2 flex-wrap justify-center">
            <Btn onClick={()=>{if(!appQrPng)return;const a=document.createElement('a');a.href=appQrPng;a.download='HONEY-STUDIO-app-QR.png';a.click();}}>ดาวน์โหลด QR</Btn>
            <Btn variant="outline" onClick={()=>{if(!appQrPng)return;openPrintWindow('QR แอพ HONEY STUDIO',`<div class="wrap box center"><div class="big">HONEY STUDIO</div><p>สแกนเพื่อเข้าสู่แอพ</p><img src="${appQrPng}" width="240" height="240" alt="QR แอพ"/><p>สมัครสมาชิก / เข้าสู่ระบบ</p><div class="muted" style="font-size:11px">${esc(MEMBER_URL)}</div></div>`);}}>พิมพ์ QR</Btn>
          </div>
        </div>
      </Modal>}
      {qrItem && (
        <Modal onClose={() => setQrItem(null)} title="รายละเอียดสินค้า" wide>
          <div className="flex flex-col items-center gap-3 py-1">
            {/* รูปด้านหน้า/หลัง */}
            {(qrItem.image || qrItem.imageBack) && (
              <div className="flex gap-3 w-full justify-center">
                {qrItem.image && (
                  <div className="text-center">
                    <img src={qrItem.image} alt="หน้า" className="w-28 h-36 object-cover rounded-xl" style={{ background: C.cream }} />
                    <div className="text-[10px] mt-1" style={{ color: C.taupe }}>ด้านหน้า</div>
                  </div>
                )}
                {qrItem.imageBack && (
                  <div className="text-center">
                    <img src={qrItem.imageBack} alt="หลัง" className="w-28 h-36 object-cover rounded-xl" style={{ background: C.cream }} />
                    <div className="text-[10px] mt-1" style={{ color: C.taupe }}>ด้านหลัง</div>
                  </div>
                )}
              </div>
            )}
            <div className="text-center">
              <div className="font-bold">{qrItem.name}</div>
              <div className="text-sm" style={{ color: C.taupe }}>รหัส: {qrItem.id} · {qrItem.cat} · {qrItem.loc}</div>
            </div>
            {/* สัดส่วน */}
            {(qrItem.size || qrItem.color || qrItem.chest || qrItem.waist || qrItem.hip || qrItem.length) && (
              <div className="grid grid-cols-3 gap-2 w-full text-xs">
                {[["ไซส์", qrItem.size], ["สี", qrItem.color], ...productMeasurements(qrItem)]
                  .filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} className="p-2 rounded-lg text-center" style={{ background: C.cream }}>
                      <div style={{ color: C.taupe }}>{k}</div><div className="font-semibold">{v}</div>
                    </div>
                  ))}
              </div>
            )}
            <QR value={productUrl(qrItem.id)} size={140} onData={setQrPng} />
            <div className="font-mono text-sm tracking-wider">{qrItem.id}</div>
            <div className="text-sm w-full rounded-lg p-3" style={{background:C.cream}}>
              <div>มัดจำ {baht(qrItem.rent)} (ราคาเช่า 1 วัน)</div>
              {[1,3,5].map(days=><div key={days}>{days} วัน = {baht(rentalPrice(qrItem,days))}</div>)}
              <div>เพิ่มวัน +50 บาท/วัน</div>
            </div>
            <div className="flex gap-2 text-xs items-center">
              <label>ป้ายกว้าง <input aria-label="ความกว้างป้าย มม." type="number" min="50" max="150" value={labelWidth} onChange={e=>setLabelWidth(Math.max(50,Math.min(150,Number(e.target.value)||50)))} className="border rounded p-1 w-16"/> มม.</label>
              <label>สูง <input aria-label="ความสูงป้าย มม." type="number" min="50" max="200" value={labelHeight} onChange={e=>setLabelHeight(Math.max(50,Math.min(200,Number(e.target.value)||70)))} className="border rounded p-1 w-16"/> มม.</label>
            </div>
            <div className="flex flex-wrap gap-2 w-full">
              <Btn icon={Printer} variant="outline" onClick={printQrOnly}>พิมพ์ QR + รหัสชุด</Btn>
              <Btn icon={Download} onClick={downloadQR}>ดาวน์โหลด QR</Btn>
            </div>
            <p className="text-xs w-full" style={{ color: C.taupe }}>เปิดป้าย PDF หน้าเดียวเพื่อพิมพ์ บน iPhone เลือกแชร์ → พิมพ์ ตั้งกระดาษเครื่องพิมพ์ให้ตรงขนาดป้าย</p>
            <p className="text-xs text-center" style={{ color: C.taupe }}>
              สแกนดูสินค้าได้ทันที · พนักงานล็อกอินเพื่อเช็คสต๊อก เช่า และคืนจาก QR เดียว
              <br /><a href={productUrl(qrItem.id)} target="_blank" rel="noreferrer" className="underline break-all" style={{ color: C.gold }}>{productUrl(qrItem.id)}</a>
            </p>
          </div>
        </Modal>
      )}

      {receipt && <Receipt o={receipt} onClose={() => setReceipt(null)} />}

      {profileOpen && <ProfileModal me={me} onClose={() => setProfileOpen(false)} onSaved={(u) => setMe(u)} />}
    </div>
  );
}

/* ============ BRAND + NAV ITEM ============ */
function Brand() {
  return (
    <div className="px-5 py-5 border-b" style={{ borderColor: C.line }}>
      <div className="flex items-center gap-2.5">
        <img src="/logo.png" alt="HONEY STUDIO" className="w-12 h-12 object-contain shrink-0" />
        <div className="leading-tight">
          <div className="font-bold tracking-wide" style={{ fontFamily: "Georgia,serif", letterSpacing: 1.5 }}>HONEY STUDIO</div>
          <div className="text-[10px]" style={{ color: C.taupe, letterSpacing: 1 }}>ระบบจัดการออเดอร์</div>
        </div>
      </div>
    </div>
  );
}
function NavItem({ n, active, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition"
      style={{ background: active ? C.goldBg : "transparent", color: active ? "#8a6d1f" : C.charcoal }}>
      <n.icon size={18} style={{ color: active ? C.gold : C.taupe }} />
      {n.label}
      {active && <ChevronRight size={15} className="ml-auto" style={{ color: C.gold }} />}
    </button>
  );
}

/* ============ ปุ่มแก้ไข/ลบ เล็ก ============ */
const IconBtn = ({ icon: Icon, onClick, color }) => (
  <button onClick={onClick} className="p-1.5 rounded-lg" style={{ background: C.cream }}><Icon size={15} style={{ color: color || C.charcoal }} /></button>
);

/* ============ สรุปยอดรายเดือนจากบัญชี (ใช้ร่วมกัน: แดชบอร์ด + หน้าบัญชีรับจ่าย) ============ */
// แยก "เดือน" ออกจากวันที่ที่เก็บเป็นข้อความไทย ("4 ก.ย. 69" หรือ "16 มิ.ย.")
// ถ้าไม่ได้กรอกปี = ถือว่าเป็นปีปัจจุบัน (ข้อมูลเดิมในระบบกรอกแบบไม่ใส่ปี)
const thMonthOf = (date) => {
  const s = String(date || "");
  const iso=/^(\d{4})-(\d{2})-\d{2}/.exec(s);
  if(iso){const mi=Number(iso[2])-1;if(mi<0||mi>11)return null;const be=(Number(iso[1])+543)%100;return {key:`${TH_MONTHS[mi]} ${be}`,sort:be*100+mi};}
  const mi = TH_MONTHS.findIndex((m) => s.includes(m));
  if (mi < 0) return null;
  const after = s.slice(s.indexOf(TH_MONTHS[mi]) + TH_MONTHS[mi].length);
  const hit = /(\d{2,4})/.exec(after);
  const be = hit ? Number(hit[1]) % 100 : (new Date().getFullYear() + 543) % 100; // ปี พ.ศ. 2 หลัก
  return { key: `${TH_MONTHS[mi]} ${be}`, sort: be * 100 + mi };
};
const NO_MONTH = "ไม่ระบุเดือน";
// รวมรายรับ/รายจ่ายต่อเดือน → [{ key, sort, in, out, n }] เรียงเก่า→ใหม่
const monthlyRows = (txns) =>
  Object.values(
    txns.reduce((m, t) => {
      const mo = thMonthOf(t.periodDate || t.date); // คืนมัดจำ นับเข้าเดือนที่รับมัดจำ
      const k = mo?.key || NO_MONTH;
      // in/out = ของร้าน (ไม่รวมมัดจำ) · depIn/depOut = รับ/คืนมัดจำ — สูตรเดียวกับ PDF
      m[k] = m[k] || { key: k, sort: mo?.sort ?? -1, in: 0, out: 0, depIn: 0, depOut: 0, n: 0 };
      const amt = Number(t.amt) || 0;
      const dep = isDepositEntry(t);
      if (t.type === "in") m[k][dep ? "depIn" : "in"] += amt;
      else m[k][dep ? "depOut" : "out"] += amt;
      m[k].n++;
      return m;
    }, {})
  ).sort((a, b) => a.sort - b.sort);

// สรุปยอดบัญชี — หน้าตา/สูตรเดียวกับ "สรุปยอดท้ายรายงาน" ใน PDF (ใช้ accountingSummary ตัวเดียวกัน)
const DEP = { fg: "#6a3fa0", bg: "#F4EDFC" };
// สรุปแบบอ่านง่าย (เหมือน PDF): ร้านได้เงินจริง ตัวใหญ่ → เงินมัดจำแยกไว้ → เงินเข้า-ออกรวมเป็นบรรทัดเล็ก
function AccountSummaryCards({ s, compact = false, entries = null }) {
  const dep = depositSummaryText(s, depositDetail(entries || []));
  return (
    <div className="space-y-2.5">
      {/* งบสั้นๆ: รายรับ − ค่าใช้จ่ายแต่ละหมวด = ร้านได้เงินจริง (เหมือน PDF) */}
      <div className="rounded-xl border-2 p-3 md:p-4" style={{ borderColor: C.green, background: C.greenBg }}>
        <div className="flex items-baseline gap-2 mb-2">
          <span className="text-sm md:text-base font-bold" style={{ color: C.green }}>ร้านได้เงินจริง (กำไรของร้าน)</span>
          <span className="text-[11px]" style={{ color: C.taupe }}>ไม่นับเงินมัดจำ</span>
        </div>
        <div className="flex justify-between text-xs md:text-sm font-semibold py-0.5"><span>รายรับของร้าน</span><span style={{ color: C.green }}>{baht(s.income)}</span></div>
        <div className="flex justify-between text-xs md:text-sm font-semibold py-0.5"><span>หัก ค่าใช้จ่ายของร้าน</span><span style={{ color: C.red }}>− {baht(s.expense)}</span></div>
        <div className="pl-3 md:pl-5">
          {entries && expenseBreakdown(entries).map(g => (
            <details key={g.cat}>
              <summary className="cursor-pointer list-none flex items-center gap-1.5 text-[11px] md:text-xs py-0.5" title="กดเพื่อดูรายการ">
                <ChevronRight size={12} style={{ color: C.taupe }} className="shrink-0" />
                <span className="min-w-0 flex-1 break-words">{g.cat} <span style={{ color: C.taupe }}>· {g.items.length} รายการ · {g.percent}%</span></span>
                <span className="whitespace-nowrap" style={{ color: C.red }}>{baht(g.total)}</span>
              </summary>
              <div className="pl-5 pb-1">
                {g.items.map((it, i) => (
                  <div key={i} className="flex gap-2 text-[10px] md:text-[11px] py-0.5" style={{ color: C.taupe }}>
                    <span className="whitespace-nowrap">{it.date}</span>
                    <span className="flex-1 min-w-0 break-words">{it.desc}</span>
                    <span className="whitespace-nowrap">{baht(it.amt)}</span>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
        <div className="flex flex-wrap justify-between items-baseline gap-2 mt-2 pt-2" style={{ borderTop: "1px solid " + C.green }}>
          <span className="text-sm md:text-base font-bold" style={{ color: C.green }}>= ร้านได้เงินจริง</span>
          <span className={(compact ? "text-xl" : "text-2xl md:text-3xl") + " font-bold whitespace-nowrap"} style={{ color: s.shopNet >= 0 ? C.green : C.red }}>{baht(s.shopNet)}</span>
        </div>
      </div>
      <div className="rounded-xl p-3 flex flex-wrap items-center justify-between gap-2" style={{ background: DEP.bg, borderLeft: "4px solid " + DEP.fg }}>
        <div className="min-w-0">
          <div className="text-xs md:text-sm font-bold" style={{ color: DEP.fg }}>เงินมัดจำลูกค้า (ไม่ใช่เงินของร้าน)</div>
          <div className="text-[11px] md:text-xs mt-0.5" style={{ color: C.charcoal }}>{dep.line}</div>
        </div>
        <div className="text-right">
          <div className="text-xs md:text-sm font-bold" style={{ color: DEP.fg }}>{dep.title}</div>
          <div className="text-[10px] md:text-[11px]" style={{ color: C.taupe }}>{dep.note}</div>
        </div>
        {dep.prev && <div className="w-full text-[11px] md:text-xs" style={{ color: DEP.fg }}>{dep.prev}</div>}
      </div>
      <p className="text-[11px]" style={{ color: C.taupe }}>เงินเข้า-ออกจริงทั้งหมด (รวมมัดจำ): รับ {baht(s.totalReceived)} − จ่าย {baht(s.totalPaid)} = {baht(s.net)} — ยอดตรงกับไฟล์ PDF</p>
    </div>
  );
}

// กราฟแท่งรายรับ/รายจ่ายรายเดือน — โชว์ตัวเลขบนหัวแท่งเลย ไม่ต้องเอาเมาส์ชี้
// ⚠️ ต้องปิด animation ของ Bar ไม่งั้น LabelList อาจไม่ถูกวาด (Chrome ไม่ repaint <g> ที่ mount ตอนว่าง)
// onPick(เดือน) = ถูกเรียกตอนกดแท่งกราฟ (ถ้าไม่ส่งมา = กดไม่ได้)
function MonthlyChart({ rows, height = 240, onPick }) {
  const data = rows.map((r) => ({ name: r.key, "รายรับ": r.in, "รายจ่าย": r.out }));
  const fmt = (v) => (v ? Number(v).toLocaleString("th-TH") : "");
  // recharts ส่ง (ข้อมูลแท่ง, index) มาให้ — เอาชื่อเดือนจาก payload
  const click = onPick ? (d) => onPick(d?.payload?.name ?? d?.name) : undefined;
  const cur = onPick ? { cursor: "pointer" } : undefined;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} barCategoryGap="25%">
        <CartesianGrid strokeDasharray="3 3" stroke={C.line} vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 12, fill: C.charcoal }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: C.taupe }} axisLine={false} tickLine={false} width={56} tickFormatter={(v) => Number(v).toLocaleString("th-TH")} />
        <Tooltip formatter={(v) => baht(v)} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="รายรับ" fill={C.green} radius={[4, 4, 0, 0]} isAnimationActive={false} onClick={click} style={cur}>
          <LabelList dataKey="รายรับ" position="top" formatter={fmt} style={{ fontSize: 11, fill: C.green, fontWeight: 600 }} />
        </Bar>
        <Bar dataKey="รายจ่าย" fill={C.red} radius={[4, 4, 0, 0]} isAnimationActive={false} onClick={click} style={cur}>
          <LabelList dataKey="รายจ่าย" position="top" formatter={fmt} style={{ fontSize: 11, fill: C.red, fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ============ 1. DASHBOARD ============ */
function Dashboard({ go, products = [], rentals = [], orders = [], txns = [], role = "" }) {
  const [rentalView,setRentalView]=useState('month');
  const [rentalDay,setRentalDay]=useState(()=>thaiToday());
  const [rentalMonth,setRentalMonth]=useState(()=>thaiToday().slice(0,7));
  const [rentalYear,setRentalYear]=useState(()=>thaiToday().slice(0,4));
  const rentalPeriod=rentalView==='day'?rentalDay:rentalView==='month'?rentalMonth:rentalYear;
  const periodTotals=rentalPeriodTotals(rentals,thaiToday(),rentalPeriod);
  const canSeeMoney = pagesForRole(role).includes("accounting");
  // แดชบอร์ด = ภาพรวมร้าน Honey Studio เท่านั้น (บัญชีสินค้าไทย-ออสแยกต่างหาก)
  const monthAsc = monthlyRows(withDepositPeriod(txns.filter((t) => bookOf(t) === "honey")));
  const totalIn = monthAsc.reduce((s, r) => s + r.in, 0);
  const totalOut = monthAsc.reduce((s, r) => s + r.out, 0);
  const totalDepHeld = monthAsc.reduce((s, r) => s + r.depIn - r.depOut, 0);
  // ===== ตัวเลขทั้งหมดคิดจากข้อมูลจริง (เดิมเป็นค่าฮาร์ดโค้ด) =====
  const totals = dashboardTotals(rentals,orders,thaiToday());
  const {sellToday,rentToday} = totals;
  const pending = orders.filter(o => o.type === "ขาย" && !["สำเร็จ","ยกเลิก"].includes(o.status)).length;
  const overdue = rentals.filter(r => r.status === "เกินกำหนด").length;
  const sum = (list, f) => list.reduce((s, x) => s + (Number(x[f]) || 0), 0);

  const kpis = [
    { label: "ยอดเช่า + ขายวันนี้", val: baht(totals.total), sub: "ไม่รวมเงินมัดจำ", up: null, icon: Coins, color: C.gold, bg: C.goldBg },
    { label: "ยอดขายสินค้าวันนี้", val: baht(totals.sellTotal), sub: `${sellToday.length} ออเดอร์ ตามวันขาย`, up: null, icon: ShoppingBag, color: C.gold, bg: C.goldBg },
    { label: "ยอดเช่าวันนี้", val: baht(totals.rentTotal), sub: `${rentToday.length} รายการ ชำระแล้ว ตามวันที่บันทึก`, up: null, icon: CalendarDays, color: C.rose, bg: C.roseBg },
    { label: "มัดจำรอคืนลูกค้า", val: baht(totals.depositTotal), sub: `${totals.held.length} รายการที่ชำระแล้ว ยังไม่คืนชุด`, up: null, icon: Wallet, color: C.blue, bg: C.blueBg },
    { label: "มัดจำครบกำหนดคืน", val: baht(totals.depositDue), sub: `${totals.due.length} รายการ วันนี้และก่อนหน้า`, up: null, icon: Clock, color: C.rose, bg: C.roseBg },
    { label: "ออเดอร์ค้าง", val: String(pending), sub: "ยังไม่สำเร็จ", up: null, icon: ShoppingBag, color: C.blue, bg: C.blueBg },
    { label: "เกินกำหนดคืน", val: String(overdue), sub: "ต้องติดตาม", up: null, icon: AlertTriangle, color: C.red, bg: C.redBg },
  ];

  // กราฟรายรับ 7 วันล่าสุด — ไล่วันย้อนหลังแล้วจับคู่กับวันที่ (ข้อความไทย) ในข้อมูลจริง
  const revData = totals.revenue;

  // สัดส่วนหมวดสินค้า — นับจากสินค้าจริงในคลัง แล้วคิดเป็น %
  // แยกชุด กับ สินค้านำเข้าจากออสเตรเลีย ไม่นับรวมกัน
  const dresses = products.filter(p => !p.importedAustralia);
  const ausProducts = products.filter(p => p.importedAustralia);
  const catCount = dresses.reduce((m, p) => { const k = p.cat || "ไม่ระบุหมวด"; m[k] = (m[k] || 0) + 1; return m; }, {});
  const catTotal = dresses.length || 1;
  const catData = Object.entries(catCount)
    .map(([name, n]) => ({ name, count: n, value: Math.round((n / catTotal) * 100) }))
    .sort((a, b) => b.count - a.count);

  return (
    <div>
      <PageHead title="แดชบอร์ด" sub={`ภาพรวมร้าน ${todayFullTH()}`} action={<Btn icon={Plus} onClick={() => go("orders")}>สร้างออเดอร์</Btn>} />
      <Card className="p-4 mb-5">
        <div className="font-bold">สรุปยอดการเช่า</div>
        <div className="flex flex-wrap items-end gap-3 my-3">
          <label className="text-xs">ดูยอดตาม<select value={rentalView} onChange={e=>setRentalView(e.target.value)} className="block border rounded-xl p-2 mt-1 bg-white" style={{borderColor:C.line}}><option value="day">รายวัน</option><option value="month">รายเดือน</option><option value="year">รายปี</option></select></label>
          {rentalView==='month'?<div className="flex gap-2">
            <label className="text-xs">เลือกเดือน<select aria-label="เลือกเดือน" value={rentalMonth.slice(5,7)} onChange={e=>setRentalMonth(`${rentalMonth.slice(0,4)}-${e.target.value}`)} className="block border rounded-xl p-2 mt-1 bg-white" style={{borderColor:C.line}}>
              {['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'].map((month,index)=><option key={month} value={String(index+1).padStart(2,'0')}>{month}</option>)}
            </select></label>
            <label className="text-xs">ปี พ.ศ.<input aria-label="ปี พ.ศ. ของเดือน" type="number" min="2443" max="10542" value={Number(rentalMonth.slice(0,4))+543} onChange={e=>{const year=Number(e.target.value)-543;if(year>=1900&&year<=9999)setRentalMonth(`${year}-${rentalMonth.slice(5,7)}`);}} className="block border rounded-xl p-2 mt-1 w-24" style={{borderColor:C.line}}/></label>
          </div>:<label className="text-xs">{rentalView==='day'?'เลือกวันที่':'เลือกปี พ.ศ.'}
            {rentalView==='day'?<input aria-label="เลือกวันที่" lang="th-TH" type="date" value={rentalDay} onChange={e=>setRentalDay(e.target.value)} className="block border rounded-xl p-2 mt-1"/>:<input aria-label="เลือกปี พ.ศ." type="number" min="2443" max="10542" value={Number(rentalYear)+543} onChange={e=>{const year=Number(e.target.value)-543;if(year>=1900&&year<=9999)setRentalYear(String(year));}} className="block border rounded-xl p-2 mt-1 w-28"/>}
          </label>}
          <button type="button" className="text-xs underline p-2" onClick={()=>{setRentalView('month');setRentalMonth(thaiToday().slice(0,7));}}>เดือนนี้</button>
        </div>
        <p className="text-xs mb-3" style={{color:C.taupe}}>{periodTotals.paidCount} รายการที่ชำระแล้ว · ตามวันที่บันทึก (เกณฑ์เดียวกับหน้าบัญชี)</p>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between"><span style={{color:C.taupe}}>ค่าเช่า</span><span>{baht(periodTotals.paidFee)}</span></div>
          <div className="flex justify-between"><span style={{color:C.taupe}}>ค่าปรับ</span><span>{baht(periodTotals.paidFine)}</span></div>
          <div className="flex justify-between"><span style={{color:C.taupe}}>ค่าเสียหาย</span><span>{baht(periodTotals.paidDamage)}</span></div>
        </div>
        <div className="flex justify-between items-baseline mt-3 pt-3 border-t" style={{borderColor:C.line}}>
          <span className="text-sm font-medium">รวมรายรับค่าเช่า</span>
          <span className="text-2xl font-bold" style={{color:C.charcoal}}>{baht(periodTotals.paidIncome)}</span>
        </div>
        <p className="text-[11px] mt-1" style={{color:C.taupe}}>ตรงกับ "รายรับของร้าน" ในหน้าบัญชี (ส่วนที่มาจากการเช่า) · ไม่รวมเงินมัดจำ{periodTotals.pendingIncome>0?` · ยังรอชำระอีก ${baht(periodTotals.pendingIncome)} (ยังไม่นับ)`:''}</p>
        {periodTotals.extraRows.length>0&&<details className="mt-3 text-xs" open>
          <summary className="cursor-pointer py-1 font-medium" style={{color:C.charcoal}}>รายการที่มีค่าปรับ/ค่าเสียหาย ({periodTotals.extraRows.length})</summary>
          <div className="mt-2 rounded-xl p-3 space-y-1.5" style={{background:C.cream}}>
            {periodTotals.extraRows.map(r=><div key={r.id} className="flex justify-between gap-2">
              <span className="min-w-0 break-words">{r.cust || '-'} <span style={{color:C.taupe}}>· {r.id}{r.paid?'':' · รอชำระ'}</span></span>
              <span className="whitespace-nowrap">{r.fine>0&&`ค่าปรับ ${baht(r.fine)}`}{r.fine>0&&r.damage>0&&' · '}{r.damage>0&&`ค่าเสียหาย ${baht(r.damage)}`}</span>
            </div>)}
          </div>
        </details>}
      </Card>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-5">
        {kpis.map(k => (
          <Card key={k.label} className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: k.bg }}><k.icon size={20} style={{ color: k.color }} /></div>
              {k.up !== null && (k.up ? <ArrowUpRight size={18} style={{ color: C.green }} /> : <ArrowDownRight size={18} style={{ color: C.red }} />)}
            </div>
            <div className="text-2xl font-bold" style={{ fontFamily: "Georgia,serif" }}>{k.val}</div>
            <div className="text-xs mt-0.5" style={{ color: C.charcoal }}>{k.label}</div>
            <div className="text-[11px]" style={{ color: C.taupe }}>{k.sub}</div>
          </Card>
        ))}
      </div>

      <Card className="p-4 mb-5">
        <div className="flex justify-between items-center gap-2 mb-3"><span className="font-bold">เงินมัดจำที่ต้องคืนลูกค้า</span><button className="text-xs underline" onClick={()=>go('orders')}>ดูรายการเช่า</button></div>
        <p className="text-xs mb-3" style={{color:C.taupe}}>คืนมัดจำพร้อมรับคืนชุด ยอดก่อนหักค่าปรับหรือค่าเสียหาย เมื่อบันทึกคืนชุดจะนำออกจากรายการนี้</p>
        {totals.held.length ? <div className="space-y-2">{[...totals.held].sort((a,b)=>a.end.localeCompare(b.end)).map(r=><div key={r.id} className="flex justify-between items-center gap-3 p-3 rounded-xl" style={{background:C.cream}}><div className="min-w-0"><div className="text-sm font-medium">{r.cust} · {r.item}</div><div className="text-xs" style={{color:C.taupe}}>{r.id} · กำหนดคืน {r.end}</div></div><div className="font-semibold shrink-0">{baht(r.deposit)}</div></div>)}</div> : <p className="text-sm" style={{color:C.taupe}}>ไม่มีเงินมัดจำรอคืน</p>}
      </Card>

      <div className="grid lg:grid-cols-3 gap-4 mb-5">
        <Card className="p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <span className="font-bold">รายรับ 7 วันล่าสุด</span>
            <span className="text-xs px-2 py-1 rounded-lg" style={{ background: C.cream, color: C.taupe }}>เช่า + ขาย</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revData}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.gold} stopOpacity={0.5} /><stop offset="100%" stopColor={C.gold} stopOpacity={0} /></linearGradient>
                <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.rose} stopOpacity={0.5} /><stop offset="100%" stopColor={C.rose} stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={C.line} vertical={false} />
              <XAxis dataKey="d" tick={{ fontSize: 12, fill: C.taupe }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: C.taupe }} axisLine={false} tickLine={false} width={40} />
              <Tooltip />
              <Area type="monotone" dataKey="เช่า" stroke={C.gold} fill="url(#g1)" strokeWidth={2} />
              <Area type="monotone" dataKey="ขาย" stroke={C.rose} fill="url(#g2)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-4">
          <span className="font-bold">สัดส่วนหมวดสินค้า</span>
          {catData.length === 0 ? (
            <div className="text-sm text-center py-10" style={{ color: C.taupe }}>ยังไม่มีสินค้าในคลัง</div>
          ) : (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={catData} dataKey="count" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3}>
                {catData.map((e, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          )}
          <div className="space-y-1.5 mt-1">
            {catData.map((c, i) => (
              <div key={c.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />{c.name}</span>
                <span style={{ color: C.taupe }}>{c.count} ชิ้น · {c.value}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ยอดรายเดือนจากบัญชีรับจ่าย */}
      {canSeeMoney && (
        <Card className="p-4 mb-5">
          <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
            <div>
              <span className="font-bold">ยอดรายเดือน</span>
              <span className="text-xs ml-2" style={{ color: C.taupe }}>จากบัญชีรับจ่าย Honey Studio</span>
            </div>
            <div className="flex items-center gap-3 text-xs flex-wrap">
              <span style={{ color: C.green }}>รายรับร้าน {baht(totalIn)}</span>
              <span style={{ color: C.red }}>รายจ่ายร้าน {baht(totalOut)}</span>
              <span className="font-semibold" style={{ color: DEP.fg }}>มัดจำคงเหลือ {baht(totalDepHeld)}</span>
              <span className="font-semibold" style={{ color: totalIn - totalOut + totalDepHeld >= 0 ? C.charcoal : C.red }}>คงเหลือสุทธิ {baht(totalIn - totalOut + totalDepHeld)}</span>
              <button onClick={() => go("accounting")} className="px-2.5 py-1 rounded-lg font-medium" style={{ background: C.goldBg, color: "#8a6d1f" }}>ดูรายละเอียด</button>
            </div>
          </div>
          {monthAsc.length === 0 ? (
            <div className="text-sm text-center py-10" style={{ color: C.taupe }}>ยังไม่มีรายการในบัญชี</div>
          ) : (
            <MonthlyChart rows={monthAsc} height={220} onPick={() => go("accounting")} />
          )}
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3"><span className="font-bold">คืนที่ต้องติดตาม</span><button onClick={() => go("orders")} className="text-xs" style={{ color: C.gold }}>ดูทั้งหมด</button></div>
          <div className="space-y-2.5">
            {rentals.filter(r => ["กำลังเช่า", "เกินกำหนด", "รับชุดแล้ว"].includes(r.status)).map(r => (
              <div key={r.id} className="flex items-center gap-3 p-2.5 rounded-xl" style={{ background: C.cream }}>
                <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: "#fff" }}><Shirt size={16} style={{ color: C.taupe }} /></div>
                <div className="flex-1 min-w-0"><div className="text-sm font-medium truncate">{r.item}</div><div className="text-xs" style={{ color: C.taupe }}>{r.cust} · ครบ {r.end}</div></div>
                <Badge s={r.status} />
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3"><span className="font-bold flex items-center gap-1.5"><AlertTriangle size={16} style={{ color: C.red }} />สตอกใกล้หมด</span><button onClick={() => go("products")} className="text-xs" style={{ color: C.gold }}>จัดการ</button></div>
          <div className="space-y-2.5">
            {dresses.filter(p => {
              const lowRent = (p.type === "เช่า" || p.type === "ทั้งคู่") && p.stockRent <= 1;
              const lowSell = (p.type === "ขาย" || p.type === "ทั้งคู่") && p.stockSell <= 1;
              return lowRent || lowSell;
            }).map(p => {
              const parts = [];
              if (p.type === "เช่า" || p.type === "ทั้งคู่") parts.push(`เช่า ${p.stockRent}`);
              if (p.type === "ขาย" || p.type === "ทั้งคู่") parts.push(`ขาย ${p.stockSell}`);
              const zero = p.stockRent === 0 && p.stockSell === 0;
              return (
              <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-xl" style={{ background: zero ? C.redBg : C.cream }}>
                <Package size={18} style={{ color: zero ? C.red : C.taupe }} />
                <div className="flex-1 min-w-0"><div className="text-sm font-medium truncate">{p.name}</div><div className="text-xs" style={{ color: C.taupe }}>{p.id} · {p.loc}</div></div>
                <span className="text-sm font-bold" style={{ color: zero ? C.red : C.gold }}>{parts.join(" · ")}</span>
              </div>
            );})}
          </div>
        </Card>
        {ausProducts.length > 0 && (
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3"><span className="font-bold flex items-center gap-1.5"><ShoppingBag size={16} style={{ color: C.red }} />สินค้าออสใกล้หมด</span><button onClick={() => go("australia")} className="text-xs" style={{ color: C.gold }}>จัดการ</button></div>
            <div className="space-y-2.5">
              {(() => {
                const low = ausProducts.filter(p => p.status !== "ปลดสต็อก" && p.stockSell <= (p.minStock || 0));
                if (!low.length) return <div className="text-sm text-center py-4" style={{ color: C.taupe }}>ยังไม่มีสินค้าถึงสต็อกขั้นต่ำ</div>;
                return low.map(p => (
                  <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-xl" style={{ background: p.stockSell === 0 ? C.redBg : C.cream }}>
                    <Package size={18} style={{ color: p.stockSell === 0 ? C.red : C.taupe }} />
                    <div className="flex-1 min-w-0"><div className="text-sm font-medium truncate">{p.name}</div><div className="text-xs" style={{ color: C.taupe }}>{p.id} · ขั้นต่ำ {p.minStock || 0}</div></div>
                    <span className="text-sm font-bold" style={{ color: p.stockSell === 0 ? C.red : C.gold }}>เหลือ {p.stockSell} {p.unit || "ชิ้น"}</span>
                  </div>
                ));
              })()}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

/* ============ 2. PRODUCTS ============ */
/* ============ จัดการหมวดหมู่ ============ */
function CategoryManager({ categories, saveEntity, deleteEntity, onClose }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function add(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true); setErr("");
    try { await saveEntity("categories", { name: name.trim() }, null); setName(""); }
    catch (e2) { setErr(e2?.message || "เพิ่มไม่สำเร็จ"); }
    finally { setBusy(false); }
  }
  return (
    <Modal onClose={onClose} title="จัดการหมวดหมู่">
      <form onSubmit={add} className="flex gap-2 mb-3">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="ชื่อหมวดหมู่ใหม่ เช่น ชุดสูท" className="flex-1 py-2.5 px-3 text-sm rounded-xl border outline-none" style={{ borderColor: C.line }} />
        <button type="submit" disabled={busy} className="px-4 rounded-xl text-sm font-medium text-white" style={{ background: C.gold, opacity: busy ? 0.7 : 1 }}>เพิ่ม</button>
      </form>
      {err && <div className="text-xs mb-2 px-3 py-2 rounded-lg" style={{ background: C.redBg, color: C.red }}>{err}</div>}
      <div className="space-y-1.5">
        {categories.length === 0 && <div className="text-xs text-center py-3" style={{ color: C.taupe }}>ยังไม่มีหมวดหมู่</div>}
        {categories.map(c => (
          <div key={c.id} className="flex items-center justify-between px-3 py-2 rounded-lg" style={{ background: C.cream }}>
            <span className="text-sm flex items-center gap-1.5"><Tag size={13} style={{ color: C.gold }} />{c.name}</span>
            <button onClick={() => deleteEntity("categories", c.id)} className="p-1 rounded-lg"><Trash2 size={14} style={{ color: C.red }} /></button>
          </div>
        ))}
      </div>
      <p className="text-[11px] mt-3" style={{ color: C.taupe }}>ลบหมวดหมู่ไม่กระทบสินค้าที่มีอยู่ (สินค้ายังเก็บชื่อหมวดเดิมไว้)</p>
    </Modal>
  );
}

/* ============ 2. PRODUCTS ============ */
function Products({ products, adjustStock, setQrItem, saveEntity, deleteEntity, categories, mode = "all", autoAdd = false, onAutoAddDone = () => {} }) {
  const [dressCriteria, setDressCriteria] = useState({...emptyDressCriteria});
  const [qrSelected, setQrSelected] = useState<string[]>([]);
  const [qrExporting, setQrExporting] = useState(false);
  const [qrError, setQrError] = useState("");
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [form, setForm] = useState(null); // {mode, data}
  const [del, setDel] = useState(null);
  const [catOpen, setCatOpen] = useState(false);
  const [stockAdj, setStockAdj] = useState(null); // { product, field, sign, label }
  const catNames = mode === "australia" ? [...new Set([...AUSTRALIA_CATEGORIES,...products.filter(p=>p.importedAustralia).map(p=>p.cat).filter(Boolean)])] : categories.map(c => c.name);

  // กรองตามโหมด: เช่า = type เช่า/ทั้งคู่, ขาย = type ขาย/ทั้งคู่
  const inMode = (p) => mode === "australia" ? p.importedAustralia === true : !p.importedAustralia && (mode === "rent" ? (p.type === "เช่า" || p.type === "ทั้งคู่") : mode === "sell" ? (p.type === "ขาย" || p.type === "ทั้งคู่") : true);
  const modeLabel = mode === "rent" ? "เช่า" : mode === "sell" ? "ขาย" : mode === "australia" ? "สินค้านำเข้าจากออสเตรเลีย" : "ทั้งหมด";

  const matchesSearch = productSearch(q);
  const list = products.filter(p => {
    const matchText = matchesSearch(p);
    const matchCat = !catFilter || p.cat === catFilter;
    return inMode(p) && matchText && matchCat && (mode === 'australia' || matchesDress(p, dressCriteria));
  });

  const defaultType = mode === "rent" ? "เช่า" : mode === "sell" || mode === "australia" ? "ขาย" : "ทั้งคู่";
  const selectedIds = qrSelected.filter(id=>products.some(p=>p.id===id));
  const toggleQr = (id:string) => setQrSelected(ids=>ids.includes(id)?ids.filter(value=>value!==id):[...ids,id]);
  async function exportQrLabels(){
    if(!selectedIds.length||qrExporting)return;
    const printTab=window.open('', '_blank');
    setQrExporting(true);setQrError("");
    try{
      const response=await fetch('/api/products/qr-labels',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:selectedIds})});
      if(!response.ok){const data=await response.json();throw new Error(data.error||'ส่งออกไม่สำเร็จ');}
      const url=URL.createObjectURL(await response.blob());
      if(printTab){printTab.location.replace(url);}
      else{window.location.assign(url);}
      window.setTimeout(()=>URL.revokeObjectURL(url),600000);
    }catch(error){printTab?.close();setQrError(error instanceof Error?error.message:'เตรียมป้ายพิมพ์ไม่สำเร็จ');}
    finally{setQrExporting(false);}
  }
  const openAdd = () => setForm({ mode: "add", data: { id: genId(mode === "australia" ? "AU-" : "HS-"), type: defaultType, importedAustralia: mode === "australia", status: "ว่าง", cat: mode === "australia" ? AUSTRALIA_CATEGORIES[0] : catNames[0] || "" } });
  const openEdit = (p) => setForm({ mode: "edit", data: p });
  // มาจากปุ่มลัด "เพิ่มสินค้าขาย" → เปิดฟอร์มเพิ่มทันที
  const [sellPick, setSellPick] = useState(false); // หน้าต่างเลือกสินค้าออสเพื่อขายออก (จากปุ่มลัด)
  useEffect(() => { if (autoAdd === "add") { openAdd(); onAutoAddDone(); } else if (autoAdd === "sell") { setSellPick(true); onAutoAddDone(); } }, [autoAdd]);

  // สรุปสต็อก (ยุบจากหน้าคลังสินค้าเดิม) — คิดจากรายการที่กรองอยู่
  const totalRent = list.filter(p => p.type === "เช่า" || p.type === "ทั้งคู่").reduce((s, p) => s + (p.stockRent || 0), 0);
  const totalSell = list.filter(p => p.type === "ขาย" || p.type === "ทั้งคู่").reduce((s, p) => s + (p.stockSell || 0), 0);
  const lowCount = list.filter(p => {
    const lowR = (p.type === "เช่า" || p.type === "ทั้งคู่") && p.stockRent <= 1;
    const lowS = (p.type === "ขาย" || p.type === "ทั้งคู่") && p.stockSell <= (p.importedAustralia ? p.minStock || 0 : 1);
    return lowR || lowS;
  }).length;
  const exportProducts = () => exportExcel([{ name: "สินค้า", rows: list.map(p => ({
    รหัส: p.id, ชื่อ: p.name, หมวด: p.cat, ประเภท: p.type, ไซส์: p.size, สี: p.color,
    "นำเข้าจากออสเตรเลีย": p.importedAustralia ? "ใช่" : "ไม่ใช่",
    "ราคาทุน": p.cost || 0,
    "ขนาด / ปริมาณ": p.packageSize || "", "หน่วยนับ": p.unit || "", "หมายเลขล็อต": p.lotNumber || "",
    "วันที่ผลิต": p.manufactureDate || "", "วันหมดอายุ": p.expiryDate || "", "สต็อกขั้นต่ำ": p.minStock || 0,
    อก: p.chest, เอว: p.waist, สะโพก: p.hip, ความยาว: p.length,
    "ค่าเช่า": p.rent, "ราคาขาย": p.sell, "สต็อกเช่า": p.stockRent, "สต็อกขาย": p.stockSell, "ตำแหน่ง": p.loc, สถานะ: p.status,
  })) }], `honey-studio-สินค้า-${modeLabel}.xlsx`);

  return (
    <div>
      <PageHead title={mode === "all" ? "สต็อกสินค้า" : `สต็อกสินค้า — ${modeLabel}`} sub={`${list.length} รายการ · ${categories.length} หมวดหมู่`} action={
        <div className="flex gap-2">
          <Btn variant="outline" icon={Download} onClick={exportProducts}>ส่งออก</Btn>
          {mode !== "australia" && <Btn variant="outline" icon={Tag} onClick={() => setCatOpen(true)}>หมวดหมู่</Btn>}
          {mode === "australia" && <Btn icon={Coins} variant="outline" onClick={() => setSellPick(true)}>ขายออก</Btn>}
          <Btn icon={Plus} onClick={openAdd}>เพิ่มสินค้า</Btn>
        </div>
      } />
      {mode !== 'australia' && <DressFinder value={dressCriteria} onChange={value=>{setDressCriteria(value);setQ('');setCatFilter('');}} />}
      {/* สรุปสต็อกรวม */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {(mode === "australia"
          // สินค้าออสไม่มีของเช่า → แสดงจำนวนรายการ + จำนวนชิ้นคงเหลือแทน "สต็อกเช่า 0" ที่ชวนเข้าใจผิด
          ? [["📦 จำนวนรายการ", list.length, C.gold], ["🛍️ คงเหลือรวม (ชิ้น)", totalSell, C.rose], ["⚠️ ถึงขั้นต่ำ", lowCount, C.red]]
          : [["📦 รวมสต็อกเช่า", totalRent, C.gold], ["🛍️ รวมสต็อกขาย", totalSell, C.rose], ["⚠️ ใกล้หมด", lowCount, C.red]]).map(([l, v, c]) => (
          <Card key={l} className="p-3 text-center">
            <div className="text-xl font-bold" style={{ color: c, fontFamily: "Georgia,serif" }}>{v}</div>
            <div className="text-[11px] mt-0.5" style={{ color: C.taupe }}>{l}</div>
          </Card>
        ))}
      </div>
      <div className="flex gap-2 mb-3 flex-wrap">
        <div className="flex-1 min-w-[200px] flex items-center gap-2 px-3 rounded-xl border" style={{ background: "#fff", borderColor: C.line }}>
          <Search size={18} style={{ color: C.taupe }} />
          <input value={q} onChange={e => setQ(e.target.value)} onPaste={e=>{const pasted=e.clipboardData.getData('text');if(/[\r\n\t]/.test(pasted)){e.preventDefault();const input=e.currentTarget;const start=input.selectionStart??q.length,end=input.selectionEnd??q.length;setQ(q.slice(0,start)+pasted.trim().replace(/[\r\n\t]+/g,', ')+q.slice(end));}}} aria-label="ค้นหาชื่อ รหัส หรือหลายรหัส" placeholder="ค้นหาชื่อ / รหัส · หลายรหัสคั่นด้วย , หรือเว้นวรรค" className="flex-1 min-w-0 py-2.5 text-sm outline-none bg-transparent" />
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="px-3 py-2.5 text-sm rounded-xl border bg-white outline-none" style={{ borderColor: C.line }}>
          <option value="">ทุกหมวดหมู่</option>
          {catNames.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="text-xs mb-3" style={{ color: C.taupe }}>พบ {list.length} รายการ</div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={list.length>0&&list.every(p=>selectedIds.includes(p.id))} onChange={e=>setQrSelected(ids=>e.target.checked?[...new Set([...ids,...list.map(p=>p.id)])]:ids.filter(id=>!list.some(p=>p.id===id)))}/>เลือกทั้งหมดที่แสดง</label>
        <span className="text-xs">เลือก {selectedIds.length} ชุด</span>
        <button type="button" className="text-xs underline" onClick={()=>setQrSelected([])}>ล้างการเลือก</button>
        <Btn icon={Printer} onClick={exportQrLabels} disabled={!selectedIds.length||selectedIds.length>500||qrExporting}>{qrExporting?'กำลังเตรียมป้าย…':`พิมพ์ QR ที่เลือก (${selectedIds.length} ชุด)`}</Btn>
      </div>
      <p className="text-xs mb-3" style={{color:C.taupe}}>รวมป้าย 50 × 70 มม. เฉพาะ QR กับรหัสชุด ในไฟล์เดียว ชุดละ 1 หน้า เลือกได้สูงสุด 500 ชุด แล้วสั่งพิมพ์ทั้งหมดพร้อมกัน</p>
      <p className="text-xs mb-3" style={{color:C.taupe}}>เลือกชุด → กดพิมพ์ QR ที่เลือก → กดพิมพ์ใน PDF บน iPhone เลือกแชร์ → พิมพ์</p>
      {qrError&&<p className="text-sm mb-3" style={{color:C.red}}>{qrError}</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {list.map(p => {
          const measures = [p.chest && `อก ${p.chest}`, p.waist && `เอว ${p.waist}`, p.hip && `สะโพก ${p.hip}`, p.length && `ยาว ${p.length}`].filter(Boolean).join(" · ");
          return (
          <Card key={p.id} className="p-4">
            <label className="flex items-center gap-2 text-xs mb-3"><input type="checkbox" checked={selectedIds.includes(p.id)} onChange={()=>toggleQr(p.id)}/>เลือกพิมพ์ QR · {p.id}</label>
            <div className="flex items-start gap-3 mb-3">
              <button onClick={() => setQrItem(p)} className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0 overflow-hidden" style={{ background: C.cream }}>
                {p.image ? <img src={p.image} alt="" className="w-full h-full object-cover" /> : <Shirt size={24} style={{ color: C.taupe }} />}
              </button>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm leading-snug">{p.name}</div>
                <div className="text-xs mt-0.5" style={{ color: C.taupe }}>{p.id} · {p.cat}</div>
                <div className="flex gap-1 mt-1 flex-wrap">
                  <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: C.goldBg, color: "#8a6d1f" }}>{p.type}</span>
                  {p.importedAustralia&&<span className="text-[10px] px-2 py-0.5 rounded-full" style={{background:C.cream,color:C.charcoal}}>นำเข้าจากออสเตรเลีย</span>}
                  {p.size && <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: C.cream, color: C.charcoal }}>ไซส์ {p.size}</span>}
                  {p.color && <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: C.cream, color: C.charcoal }}>{p.color}</span>}
                </div>
              </div>
              <button onClick={() => setQrItem(p)} className="shrink-0 p-1.5 rounded-lg" style={{ background: C.cream }}><QrCode size={18} style={{ color: C.charcoal }} /></button>
            </div>
            {measures && <div className="text-[11px] mb-2" style={{ color: C.taupe }}>{measures} (นิ้ว)</div>}
            {p.importedAustralia&&<div className="text-xs space-y-1 mb-3" style={{color:C.charcoal}}>
              {p.packageSize&&<div>ขนาด / ปริมาณ: {p.packageSize}</div>}
              {p.lotNumber&&<div>ล็อต: {p.lotNumber}</div>}
              {p.manufactureDate&&<div>วันที่ผลิต: {p.manufactureDate}</div>}
              {p.expiryDate&&<div>วันหมดอายุ: {p.expiryDate}</div>}
              <div style={{color:p.stockSell<=(p.minStock||0)?C.red:C.taupe}}>สต็อกขั้นต่ำ: {p.minStock||0} {p.unit||'ชิ้น'}{p.stockSell<=(p.minStock||0)?' · ถึงขั้นต่ำแล้ว':''}</div>
            </div>}
            {parseUrls(p.defects).length > 0 && (
              <div className="mb-2">
                <div className="text-[11px] mb-1 flex items-center gap-1" style={{ color: C.red }}><AlertTriangle size={11} />ตำหนิ {parseUrls(p.defects).length} จุด</div>
                <div className="flex gap-1 flex-wrap">
                  {parseUrls(p.defects).slice(0, 5).map((u, i) => (
                    <a key={i} href={u} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-lg overflow-hidden" style={{ background: C.cream }}>
                      <img src={u} alt="" className="w-full h-full object-cover" />
                    </a>
                  ))}
                  {parseUrls(p.defects).length > 5 && <span className="text-[10px] self-center" style={{ color: C.taupe }}>+{parseUrls(p.defects).length - 5}</span>}
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              <div className="p-2 rounded-lg" style={{ background: C.cream }}><div style={{ color: C.taupe }}>{p.importedAustralia?'ราคาทุน':'ค่าเช่า'}</div><div className="font-bold">{p.importedAustralia?baht(p.cost||0):p.rent ? baht(p.rent) : "—"}</div></div>
              <div className="p-2 rounded-lg" style={{ background: C.cream }}><div style={{ color: C.taupe }}>ราคาขาย</div><div className="font-bold">{p.sell ? baht(p.sell) : "—"}</div></div>
            </div>
            {/* คลังเช่า */}
            {(p.type === "เช่า" || p.type === "ทั้งคู่") && (
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span style={{ color: C.taupe }}>📦 คลังเช่า: <b style={{ color: p.stockRent === 0 ? C.red : C.charcoal }}>{p.stockRent}</b> ชิ้น</span>
                <div className="flex gap-1">
                  <button onClick={() => setStockAdj({ product: p, field: "stockRent", sign: -1, label: "เบิกชุดออก (คลังเช่า)" })} className="px-2 py-1 rounded-lg font-medium" style={{ background: C.roseBg, color: C.charcoal }}>เบิก</button>
                  <button onClick={() => setStockAdj({ product: p, field: "stockRent", sign: 1, label: "รับชุดคืน (คลังเช่า)" })} className="px-2 py-1 rounded-lg font-medium" style={{ background: C.greenBg, color: C.charcoal }}>คืน</button>
                </div>
              </div>
            )}
            {/* คลังขาย */}
            {(p.type === "ขาย" || p.type === "ทั้งคู่") && (
              <div className="flex items-center justify-between text-xs mb-2">
                <span style={{ color: C.taupe }}>🛍️ คลังขาย: <b style={{ color: p.stockSell === 0 ? C.red : C.charcoal }}>{p.stockSell}</b> {p.importedAustralia?p.unit||'ชิ้น':'ชิ้น'}</span>
                <div className="flex gap-1">
                  <button onClick={() => setStockAdj({ product: p, field: "stockSell", sign: -1, label: "ตัดสต็อกขายออก (คลังขาย)" })} className="px-2 py-1 rounded-lg font-medium" style={{ background: C.roseBg, color: C.charcoal }}>ขายออก</button>
                  <button onClick={() => setStockAdj({ product: p, field: "stockSell", sign: 1, label: "รับสินค้าเข้า (คลังขาย)" })} className="px-2 py-1 rounded-lg font-medium" style={{ background: C.greenBg, color: C.charcoal }}>รับเข้า</button>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: C.line }}>
              <Badge s={p.status} />
              <div className="flex gap-1">
                <IconBtn icon={Pencil} onClick={() => openEdit(p)} />
                <IconBtn icon={Trash2} color={C.red} onClick={() => setDel(p)} />
              </div>
            </div>
          </Card>
        );})}
      </div>

      {form && (
        <FormModal
          title={mode === "australia" ? (form.mode === "add" ? "เพิ่มสินค้าออสเตรเลีย" : "แก้ไขสินค้าออสเตรเลีย") : form.mode === "add" ? "เพิ่มสินค้า" : "แก้ไขสินค้า"}
          fields={mode === "australia" ? australiaProductFields(form.mode === "edit", form.mode === "edit" ? form.data.cat : "") : productFields(form.mode === "edit", catNames)}
          initial={form.data}
          onClose={() => setForm(null)}
          onSubmit={async (data) => { await saveEntity("products", {...data,importedAustralia:mode === "australia",...(mode === "australia" ? {type:"ขาย"} : {})}, form.mode === "edit" ? form.data.id : null); setForm(null); }}
        />
      )}
      {del && <ConfirmDelete name={del.name} onClose={() => setDel(null)} onConfirm={async () => { await deleteEntity("products", del.id); setDel(null); }} />}
      {catOpen && <CategoryManager categories={categories} saveEntity={saveEntity} deleteEntity={deleteEntity} onClose={() => setCatOpen(false)} />}
      {stockAdj && <StockAdjustModal info={stockAdj} adjustStock={adjustStock} saveEntity={saveEntity} onClose={() => setStockAdj(null)} />}
      {sellPick && <SellPickModal products={products.filter(p => p.importedAustralia && p.status !== "ปลดสต็อก")} onClose={() => setSellPick(false)}
        onPick={(p) => { setSellPick(false); setStockAdj({ product: p, field: "stockSell", sign: -1, label: "ขายสินค้า" }); }} />}
    </div>
  );
}

/* ============ เลือกสินค้าออสเพื่อขายออก (ปุ่มลัด "ขายออก") ============ */
function SellPickModal({ products, onPick, onClose }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const match = productSearch(q);
  // หมวดที่มีสินค้าจริง + จำนวน (ให้กดกรองได้เร็ว ไม่ต้องเลื่อนหา 155 รายการ)
  const cats = Object.entries(products.reduce((m, p) => { const k = p.cat || "อื่น ๆ"; m[k] = (m[k] || 0) + 1; return m; }, {})).sort((a: any, b: any) => b[1] - a[1]);
  const list = products.filter(p => match(p) && (!cat || (p.cat || "อื่น ๆ") === cat)).sort((a, b) => (b.stockSell > 0 ? 1 : 0) - (a.stockSell > 0 ? 1 : 0));
  const chip = (key, label, n) => (
    <button key={key || "all"} type="button" onClick={() => setCat(key)} className="px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0"
      style={{ background: cat === key ? C.charcoal : "#fff", color: cat === key ? "#fff" : C.charcoal, borderColor: cat === key ? C.charcoal : C.line }}>{label} <span style={{ opacity: .6 }}>{n}</span></button>
  );
  return (
    <Modal onClose={onClose} title="ขายออก — เลือกสินค้า" wide>
      <div className="space-y-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: C.taupe }} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="พิมพ์ชื่อสินค้า หรือรหัส AU-..."
            className="w-full pl-9 pr-9 py-2.5 text-sm rounded-xl border outline-none" style={{ borderColor: C.line }} />
          {q && <button type="button" onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 p-1"><X size={16} style={{ color: C.taupe }} /></button>}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {chip("", "ทั้งหมด", products.length)}
          {cats.map(([k, n]) => chip(k, k, n))}
        </div>
        <div className="text-[11px]" style={{ color: C.taupe }}>แตะที่สินค้าเพื่อขาย · พบ {list.length} รายการ</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[58vh] overflow-y-auto pr-1">
          {list.length === 0 && <div className="col-span-full text-sm text-center py-6" style={{ color: C.taupe }}>ไม่พบสินค้า</div>}
          {list.map(p => {
            const out = (p.stockSell || 0) <= 0;
            return (
              <button key={p.id} type="button" disabled={out} onClick={() => onPick(p)} className="flex flex-col rounded-xl overflow-hidden text-left border active:scale-95 transition"
                style={{ background: "#fff", borderColor: C.line, opacity: out ? 0.45 : 1 }}>
                <div className="relative w-full aspect-square flex items-center justify-center" style={{ background: C.cream }}>
                  {p.image ? <img src={p.image} alt="" loading="lazy" className="w-full h-full object-contain" /> : <ShoppingBag size={28} style={{ color: C.taupe }} />}
                  <span className="absolute top-1.5 right-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: out ? C.red : "rgba(255,255,255,.92)", color: out ? "#fff" : C.charcoal }}>
                    {out ? "หมด" : `เหลือ ${p.stockSell} ${p.unit || "ชิ้น"}`}
                  </span>
                </div>
                <div className="p-2">
                  <div className="text-[13px] font-medium leading-snug line-clamp-2" style={{ minHeight: "2.5em" }}>{p.name}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: C.taupe }}>{p.id}{p.packageSize ? ` · ${p.packageSize}` : ""}</div>
                  {p.sell > 0 && <div className="text-sm font-bold mt-0.5" style={{ color: C.gold }}>{baht(p.sell)}</div>}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}

/* ============ ปรับสต็อก (กรอกจำนวน + ยืนยัน กันเผลอกด) ============ */
// ช่องทางการขายสินค้าออสเตรเลีย (ตอนกด "ขายออก")
const SALE_CHANNELS = ["หน้าร้าน", "Facebook", "LINE", "Shopee", "TikTok", "Lazada", "อื่น ๆ"];

function StockAdjustModal({ info, adjustStock, saveEntity = null, onClose }) {
  const { product, field, sign, label } = info;
  const current = product[field] || 0;
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const isOut = sign < 0;
  // ขายสินค้าออส = กรอกช่องทาง/ลูกค้า/ราคา แล้วลงรายรับในบัญชีรับจ่ายให้อัตโนมัติ
  const isSale = isOut && field === "stockSell" && product.importedAustralia && !!saveEntity;
  const [channel, setChannel] = useState(SALE_CHANNELS[0]);
  const [channelOther, setChannelOther] = useState("");
  const [customer, setCustomer] = useState("");
  const [price, setPrice] = useState(product.sell || "");
  const [err, setErr] = useState("");
  const unit = product.unit || "ชิ้น";
  const n = Math.max(0, Math.floor(Number(qty) || 0));
  const next = Math.max(0, current + sign * n);
  const tooMuch = isOut && n > current; // เบิก/ขายออกมากกว่าที่มี
  const color = isOut ? C.red : C.green;
  const unitPrice = Math.max(0, Number(price) || 0);
  const total = Math.round(unitPrice * n * 100) / 100;
  const channelName = channel === "อื่น ๆ" ? (channelOther.trim() || "อื่น ๆ") : channel;
  // ราคาไม่บังคับ: ไม่ใส่ราคา = ตัดสต็อกอย่างเดียว · ใส่ราคา = ตัดสต็อก + ลงรายรับ
  const saleInvalid = false;
  const recordIncome = isSale && total > 0;

  async function apply() {
    if (n <= 0 || tooMuch || saleInvalid) return;
    setBusy(true); setErr("");
    try {
      if (recordIncome) {
        // ลงรายรับก่อน ถ้าบันทึกไม่ได้จะไม่ตัดสต็อก
        const desc = `ขายสินค้าออส ${product.id} ${product.name} × ${n} ${unit} (${baht(unitPrice)}/${unit}) · ช่องทาง ${channelName}${customer.trim() ? ` · ลูกค้า ${customer.trim()}` : ""}`;
        // สินค้าออส → ลงบัญชี "สินค้าไทย-ออส" (แยกจาก Honey Studio)
        await saveEntity("transactions", { id: genId("T-"), date: todayTH(), desc, cat: "รายรับ-ขาย", type: "in", amt: total, payee: channelName, book: product.importedAustralia ? "thai-aus" : "honey" }, null);
      }
      await adjustStock(product.id, field, sign * n);
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} title={label}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: C.cream }}>
          <div className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 overflow-hidden" style={{ background: "#fff" }}>
            {product.image ? <img src={product.image} alt="" className="w-full h-full object-cover" /> : <Shirt size={20} style={{ color: C.taupe }} />}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{product.name}</div>
            <div className="text-xs" style={{ color: C.taupe }}>{product.id} · คงเหลือ <b style={{ color: C.charcoal }}>{current}</b> {unit}</div>
          </div>
        </div>

        <div>
          <label className="text-xs" style={{ color: C.taupe }}>จำนวน ({unit})</label>
          <div className="flex items-center gap-2 mt-1">
            <button type="button" onClick={() => setQty(q => Math.max(1, Math.floor(Number(q) || 1) - 1))} className="w-10 h-10 rounded-xl text-lg font-bold shrink-0" style={{ background: C.cream }}>−</button>
            <input type="number" min={1} value={qty} onChange={e => setQty(e.target.value)} autoFocus
              className="flex-1 text-center py-2.5 text-base font-bold rounded-xl border outline-none" style={{ borderColor: tooMuch ? C.red : C.line }} />
            <button type="button" onClick={() => setQty(q => Math.floor(Number(q) || 0) + 1)} className="w-10 h-10 rounded-xl text-lg font-bold shrink-0" style={{ background: C.cream }}>+</button>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm px-1">
          <span style={{ color: C.taupe }}>คงเหลือหลังปรับ</span>
          <span className="font-bold" style={{ color }}>{current} → {next} {unit}</span>
        </div>
        {tooMuch && <div className="text-xs px-3 py-2 rounded-lg" style={{ background: C.redBg, color: C.red }}>มีของแค่ {current} {unit} เบิก/ขายออกได้ไม่เกินนี้</div>}

        {isSale && (
          <div className="space-y-3 p-3 rounded-xl border" style={{ borderColor: C.line }}>
            <div>
              <label className="text-xs" style={{ color: C.taupe }}>ช่องทางการขาย</label>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {SALE_CHANNELS.map(ch => (
                  <button key={ch} type="button" onClick={() => setChannel(ch)} className="px-3 py-1.5 rounded-full text-xs font-medium border"
                    style={{ background: channel === ch ? C.charcoal : "#fff", color: channel === ch ? "#fff" : C.charcoal, borderColor: channel === ch ? C.charcoal : C.line }}>{ch}</button>
                ))}
              </div>
              {channel === "อื่น ๆ" && <input value={channelOther} onChange={e => setChannelOther(e.target.value)} placeholder="ระบุช่องทาง"
                className="w-full mt-2 px-3 py-2 text-sm rounded-xl border outline-none" style={{ borderColor: C.line }} />}
            </div>
            <div>
              <label className="text-xs" style={{ color: C.taupe }}>ชื่อลูกค้า (เว้นว่างได้)</label>
              <input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="เช่น k.มุก"
                className="w-full mt-1 px-3 py-2 text-sm rounded-xl border outline-none" style={{ borderColor: C.line }} />
            </div>
            <div>
              <label className="text-xs" style={{ color: C.taupe }}>ราคาขายต่อ{unit} (บาท) — ไม่ใส่ก็ได้</label>
              <input type="number" min={0} step="any" value={price} onChange={e => setPrice(e.target.value)} placeholder="เว้นว่างได้"
                className="w-full mt-1 px-3 py-2 text-sm rounded-xl border outline-none" style={{ borderColor: C.line }} />
            </div>
            {recordIncome && <div className="flex items-center justify-between text-sm px-1">
              <span style={{ color: C.taupe }}>ยอดขายรวม</span>
              <span className="font-bold" style={{ color: C.green }}>{baht(total)}</span>
            </div>}
            <div className="text-[11px]" style={{ color: C.taupe }}>{recordIncome
              ? "กดยืนยันแล้ว ระบบจะตัดสต็อก และลงรายรับ (หมวด รายรับ-ขาย) ในบัญชี สินค้าไทย-ออส ให้อัตโนมัติ"
              : "ไม่ได้ใส่ราคา → ตัดสต็อกอย่างเดียว ไม่ลงบัญชีรับจ่าย"}</div>
          </div>
        )}
        {err && <div className="text-xs px-3 py-2 rounded-lg" style={{ background: C.redBg, color: C.red }}>{err}</div>}

        <div className="flex gap-2 pt-1">
          <Btn variant="outline" onClick={onClose}>ยกเลิก</Btn>
          <button type="button" onClick={apply} disabled={busy || n <= 0 || tooMuch || saleInvalid}
            className="flex-1 py-2.5 rounded-xl font-medium text-sm text-white transition active:scale-95" style={{ background: color, opacity: (busy || n <= 0 || tooMuch || saleInvalid) ? 0.5 : 1 }}>
            {busy ? "กำลังบันทึก..." : isSale ? (recordIncome ? `ยืนยันขาย ${n} ${unit} · ${baht(total)}` : `ยืนยันขาย ${n} ${unit}`) : `ยืนยัน ${isOut ? "−" : "+"}${n} ${unit}`}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ============ 4. CUSTOMERS ============ */
function Customers({ customers, orders, rentals=[], products=[], saveEntity, deleteEntity }) {
  const [sel, setSel] = useState(null);
  const [receipt, setReceipt] = useState<Parameters<typeof RentalReceipt>[0]['rental'] | null>(null);
  const [saleReceipt, setSaleReceipt] = useState<Parameters<typeof Receipt>[0]['o'] | null>(null);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const openAdd = () => setForm({ mode: "add", data: { id: genId("C") } });
  const openEdit = (c) => setForm({ mode: "edit", data: c });
  const customerRentals = (c) => rentals.filter(r => {
    const phone=memberPhone(c.phone);
    return phone ? memberPhone(r.phone)===phone : !memberPhone(r.phone)&&memberName(r.cust)===memberName(c.name);
  });
  return (
    <div>
      <PageHead title="ลูกค้า" sub={`${customers.length} รายชื่อ`} action={<Btn icon={Plus} onClick={openAdd}>เพิ่มลูกค้า</Btn>} />
      <p className="text-sm mb-4" style={{color:C.taupe}}>พนักงานบันทึกชื่อและเบอร์โทรให้ลูกค้าก่อน ระบบสร้างสมาชิกและเชื่อมรายการเช่าอัตโนมัติ ลูกค้าใช้ชื่อและเบอร์เดียวกันเข้าสู่ระบบเพื่อดูรายการจองและแต้มสะสม</p>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto" role="region" aria-label="ตารางรายชื่อลูกค้า" tabIndex={0}>
          <table className="w-full min-w-[760px] text-sm text-left">
            <caption className="sr-only">รายชื่อลูกค้าและข้อมูลการใช้บริการ</caption>
            <thead style={{ background: C.cream, color: C.charcoal }}>
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">ลูกค้า</th>
                <th scope="col" className="px-4 py-3 font-semibold">เบอร์โทร</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right whitespace-nowrap">รายการเช่า</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">ออเดอร์</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right whitespace-nowrap">ยอดสะสม (บาท)</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {customers.map(c => <tr key={c.id} className="border-t hover:bg-stone-50" style={{ borderColor: C.line }}>
                <th scope="row" className="px-4 py-3 font-normal">
                  <button type="button" onClick={() => setSel(c)} className="text-left font-semibold hover:underline">{c.name}</button>
                  <div className="text-xs mt-1" style={{ color: C.taupe }}>{c.id}</div>
                </th>
                <td className="px-4 py-3 whitespace-nowrap">{c.phone || '—'}</td>
                <td className="px-4 py-3 text-right tabular-nums">{customerRentals(c).length}</td>
                <td className="px-4 py-3 text-right tabular-nums">{c.orders || 0}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap" style={{ color: C.gold }}>{baht(c.spent)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end items-center gap-1 whitespace-nowrap">
                    <button type="button" onClick={() => setSel(c)} className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-sm mr-1" style={{ borderColor: C.line }} aria-label={`ดูข้อมูลและออกใบเสร็จ ${c.name}`}><Eye size={15} />ดูข้อมูล / ใบเสร็จ</button>
                    <button type="button" onClick={() => openEdit(c)} className="p-2 rounded-lg hover:bg-stone-100" aria-label={`แก้ไขลูกค้า ${c.name}`}><Pencil size={16} /></button>
                    <button type="button" onClick={() => setDel(c)} className="p-2 rounded-lg hover:bg-red-50" style={{ color: C.red }} aria-label={`ลบลูกค้า ${c.name}`}><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>)}
              {customers.length === 0 && <tr><td colSpan={6} className="text-center py-10" style={{ color: C.taupe }}>ยังไม่มีรายชื่อลูกค้า</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      {sel && (
        <Modal onClose={() => setSel(null)} title={sel.name} wide>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span style={{ color: C.taupe }}>เบอร์โทร</span><span className="font-medium">{sel.phone}</span></div>
            <div className="flex justify-between"><span style={{ color: C.taupe }}>LINE</span><span className="font-medium">{sel.line}</span></div>
            <div className="flex justify-between"><span style={{ color: C.taupe }}>ที่อยู่</span><span className="font-medium">{sel.addr}</span></div>
            <div className="flex justify-between"><span style={{ color: C.taupe }}>ยอดใช้จ่ายสะสม</span><span className="font-bold" style={{ color: C.gold }}>{baht(sel.spent)}</span></div>
            <div className="pt-2 border-t" style={{ borderColor: C.line }}>
              <div className="font-semibold mb-2">รายการสำหรับออกใบเสร็จ</div>
              <p className="text-xs mb-2" style={{color:C.taupe}}>เลือกรายการเพื่อดูใบเสร็จ พิมพ์ หรือบันทึก PDF</p>
              {customerRentals(sel).map(r => (
                <div key={r.id} className="flex justify-between items-center gap-3 py-2">
                  <div className="text-xs"><div className="font-medium">{r.item} · {r.id}</div><div style={{color:C.taupe}}>รับ {r.start} · คืน {r.end}</div><div>ค่าเช่า {baht(r.fee)} · มัดจำ {baht(r.deposit)} · {r.paymentStatus}</div></div>
                  <div className="flex flex-col items-end gap-2 shrink-0"><Badge s={r.status} /><button type="button" className="flex items-center gap-1 text-xs underline" onClick={() => setReceipt(r)} aria-label={`ออกใบเสร็จรายการเช่า ${r.id}`}><Printer size={13} />{r.paymentStatus === 'ชำระแล้ว' || Number(r.paidAmount) > 0 ? 'ออกใบเสร็จ' : 'สรุป / รอชำระ'}</button></div>
                </div>
              ))}
              {!customerRentals(sel).length&&<p className="text-xs mb-2" style={{color:C.taupe}}>ยังไม่มีรายการเช่า</p>}
              {orders.filter(o => o.cust === sel.name).map(o => (
                <div key={o.id} className="flex justify-between items-center gap-3 py-2"><div className="text-xs"><div>{o.items} · {o.id}</div><div style={{color:C.taupe}}>{o.date} · {baht(o.total)}</div></div><div className="flex flex-col items-end gap-2 shrink-0"><Badge s={o.status} /><button type="button" className="flex items-center gap-1 text-xs underline" onClick={() => setSaleReceipt(o)} aria-label={`ออกใบเสร็จรายการขาย ${o.id}`}><Printer size={13} />ออกใบเสร็จ</button></div></div>
              ))}
              {!orders.some(o => o.cust === sel.name) && <p className="text-xs" style={{color:C.taupe}}>ยังไม่มีรายการซื้อ</p>}
            </div>
          </div>
        </Modal>
      )}
      {receipt && <RentalReceipt rental={receipt} onClose={() => setReceipt(null)} />}
      {saleReceipt && <Receipt o={saleReceipt} onClose={() => setSaleReceipt(null)} />}
      {form && (
        <FormModal
          title={form.mode === "add" ? "เพิ่มลูกค้า" : "แก้ไขลูกค้า"}
          fields={customerFields(form.mode === "edit")}
          initial={form.data}
          products={products.filter(p=>['เช่า','ทั้งคู่'].includes(p.type)&&p.stockRent>0&&!['ซัก','ซ่อม','ปลดสต็อก'].includes(p.status))}
          onClose={() => setForm(null)}
          onSubmit={async (data) => {
            const {rentalCode,rentalStart,rentalEnd,rentalFee,rentalDiscount,rentalNet,rentalDeposit,rentalPayment,...customer}=data;
            const rental=rentalCode?{code:rentalCode,start:rentalStart,end:rentalEnd,fee:rentalFee,discount:rentalDiscount,deposit:rentalDeposit,paymentStatus:rentalPayment}:undefined;
            await saveEntity("customers", {...customer,rental}, form.mode === "edit" ? form.data.id : null);setForm(null);
          }}
        />
      )}
      {del && <ConfirmDelete name={del.name} onClose={() => setDel(null)} onConfirm={async () => { await deleteEntity("customers", del.id); setDel(null); }} />}
    </div>
  );
}

/* ============ 5. ORDERS ============ */
function Orders({ orders, setReceipt, saveEntity, deleteEntity, loadAll, rentals, advanceRental, canEdit, me, shipments, makeTrack, customers, products = [] }) {
  const [section, setSection] = useState("rentals");
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  // คำสั่งซื้อ = ขายเท่านั้น
  const visible = canEdit ? orders : orders.filter(o => me && (o.cust.includes(me.name) || me.name.includes(o.cust)));
  const list = visible.filter(o => o.type === "ขาย");
  const openAdd = () => setForm({ mode: "add", data: { id: genId("ORD-"), type: "ขาย", status: "รอชำระ" } });
  const openEdit = (o) => setForm({ mode: "edit", data: o });

  // แท็บสลับ คำสั่งซื้อ / การจัดส่ง (เฉพาะพนักงานขึ้นไป)
  const sectionToggle = (
    <div className="flex gap-2 mb-4">
      {[["rentals", "รายการเช่า"], ["orders", "รายการขาย"], ["shipping", "🚚 การจัดส่ง"]].map(([id, label]) => (
        <button key={id} onClick={() => setSection(id)} className="px-4 py-2 rounded-xl text-sm font-medium" style={{ background: section === id ? C.gold : "#fff", color: section === id ? "#fff" : C.charcoal, border: "1px solid " + (section === id ? C.gold : C.line) }}>{label}</button>
      ))}
    </div>
  );

  if(section==='rentals')return <div>{canEdit&&sectionToggle}<Rentals rentals={rentals} advanceRental={advanceRental} saveEntity={saveEntity} deleteEntity={deleteEntity} loadAll={loadAll} canEdit={canEdit} me={me} customers={customers} products={products} title="รายการเช่า" addLabel="สร้างรายการเช่า"/></div>;

  // โหมดการจัดส่ง
  if (canEdit && section === "shipping") {
    return (<div>{sectionToggle}<Shipping shipments={shipments} makeTrack={makeTrack} saveEntity={saveEntity} deleteEntity={deleteEntity} canEdit={canEdit} /></div>);
  }

  return (
    <div>
      {canEdit && sectionToggle}
      <PageHead title="คำสั่งซื้อ (ขาย)" sub={canEdit ? "รายการขายทั้งหมด" : "ออเดอร์ของคุณ"} action={canEdit ? <Btn icon={Plus} onClick={openAdd}>สร้างคำสั่งซื้อ</Btn> : null} />
      {list.length === 0 && <div className="text-sm text-center py-8" style={{ color: C.taupe }}>ยังไม่มีรายการขาย</div>}
      <Card className="overflow-hidden">
        {list.map((o, i, arr) => (
          <div key={o.id} className="flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: i < arr.length - 1 ? "1px solid " + C.line : "none" }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: o.type === "เช่า" ? C.roseBg : C.goldBg }}>
              {o.type === "เช่า" ? <CalendarDays size={18} style={{ color: C.rose }} /> : <ShoppingBag size={18} style={{ color: C.gold }} />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2"><span className="font-semibold text-sm">{o.id}</span><span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: C.cream, color: C.taupe }}>{o.type}</span></div>
              <div className="text-xs truncate" style={{ color: C.taupe }}>{o.cust} · {o.items}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-bold text-sm">{baht(o.total)}</div>
              <Badge s={o.status} />
            </div>
            <div className="flex gap-1 shrink-0">
              <IconBtn icon={Printer} onClick={() => setReceipt(o)} />
              {canEdit && <IconBtn icon={Pencil} onClick={() => openEdit(o)} />}
              {canEdit && <IconBtn icon={Trash2} color={C.red} onClick={() => setDel(o)} />}
            </div>
          </div>
        ))}
      </Card>
      {form && (
        <FormModal
          title={form.mode === "add" ? "สร้างคำสั่งซื้อ" : "แก้ไขคำสั่งซื้อ"}
          fields={orderFields(form.mode === "edit")}
          initial={form.data}
          customers={customers}
          products={products}
          onClose={() => setForm(null)}
          onSubmit={async (data) => { await saveEntity("orders", { ...data, type: "ขาย" }, form.mode === "edit" ? form.data.id : null); setForm(null); }}
        />
      )}
      {del && <ConfirmDelete name={del.id} onClose={() => setDel(null)} onConfirm={async () => { await deleteEntity("orders", del.id); setDel(null); }} />}
    </div>
  );
}

/* ============ RECEIPT ============ */
function Receipt({ o, onClose }) {
  // ปุ่ม "พิมพ์" และ "บันทึก PDF" ใช้หน้าต่างพิมพ์ของเบราว์เซอร์ตัวเดียวกัน
  // (เลือกเครื่องพิมพ์เป็น "บันทึกเป็น PDF" ก็ได้ไฟล์ PDF)
  const printReceipt = () => {
    openPrintWindow(`ใบเสร็จ ${o.id}`,
      `<div class="wrap box">
        <div class="center" style="border-bottom:1px solid #EAE2D4;padding-bottom:12px;margin-bottom:12px">
          <div style="font-size:20px;font-weight:700;letter-spacing:2px">HONEY STUDIO</div>
          <div class="muted" style="font-size:12px">ร้านเช่า–ขาย ชุด รองเท้า กระเป๋า</div>
          <div class="muted" style="font-size:12px">โทร 074-000-000 · LINE @honeystudio</div>
        </div>
        <div class="row"><span class="muted">เลขที่</span><span>${esc(o.id)}</span></div>
        <div class="row"><span class="muted">วันที่</span><span>${esc(o.date)}</span></div>
        <div class="row"><span class="muted">ลูกค้า</span><span>${esc(o.cust)}</span></div>
        <div class="line"></div>
        <div class="row"><span>${esc(o.items)}</span><span>${esc(baht(o.total))}</span></div>
        <div class="muted" style="font-size:12px">ประเภท: ${esc(o.type)}</div>
        <div class="line"></div>
        <div class="row" style="font-size:16px;font-weight:700"><span>ยอดสุทธิ</span><span>${esc(baht(o.total))}</span></div>
        <div class="center muted" style="font-size:12px;margin-top:12px">ขอบคุณที่ใช้บริการ</div>
      </div>`);
  };

  return (
    <Modal onClose={onClose} title="ใบเสร็จรับเงิน" wide>
      <div className="border rounded-xl p-5" style={{ borderColor: C.line }}>
        <div className="text-center mb-4 pb-4 border-b" style={{ borderColor: C.line }}>
          <div className="text-xl font-bold" style={{ fontFamily: "Georgia,serif", letterSpacing: 2 }}>HONEY STUDIO</div>
          <div className="text-xs" style={{ color: C.taupe }}>ร้านเช่า–ขาย ชุด รองเท้า กระเป๋า</div>
          <div className="text-xs" style={{ color: C.taupe }}>โทร 074-000-000 · LINE @honeystudio</div>
        </div>
        <div className="flex justify-between text-sm mb-1"><span style={{ color: C.taupe }}>เลขที่</span><span className="font-medium">{o.id}</span></div>
        <div className="flex justify-between text-sm mb-1"><span style={{ color: C.taupe }}>วันที่</span><span>{o.date}</span></div>
        <div className="flex justify-between text-sm mb-3"><span style={{ color: C.taupe }}>ลูกค้า</span><span>{o.cust}</span></div>
        <div className="border-t border-b py-3 my-2" style={{ borderColor: C.line }}>
          <div className="flex justify-between text-sm"><span>{o.items}</span><span>{baht(o.total)}</span></div>
          <div className="text-xs mt-1" style={{ color: C.taupe }}>ประเภท: {o.type}</div>
        </div>
        <div className="flex justify-between font-bold text-base mb-4"><span>ยอดสุทธิ</span><span style={{ color: C.gold }}>{baht(o.total)}</span></div>
        <div className="text-center text-xs" style={{ color: C.taupe }}>ขอบคุณที่ใช้บริการ 🍯</div>
      </div>
      <div className="flex gap-2 mt-4">
        <Btn icon={Printer} variant="outline" onClick={printReceipt}>พิมพ์</Btn>
        <Btn icon={Download} onClick={printReceipt}>บันทึก PDF</Btn>
      </div>
      <p className="text-xs text-center mt-2" style={{ color: C.taupe }}>บันทึก PDF: ในหน้าต่างพิมพ์ ให้เลือกเครื่องพิมพ์เป็น “บันทึกเป็น PDF”</p>
    </Modal>
  );
}

/* ============ 6. SHIPPING ============ */
function Shipping({ shipments, makeTrack, saveEntity, deleteEntity, canEdit }) {
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const carriers = CARRIERS;
  const openAdd = () => setForm({ id: genId("SH-"), carrier: "Kerry" });
  return (
    <div>
      <PageHead title="การจัดส่ง" sub="สร้างเลขแทร็กกิ้ง · ติดตามสถานะ" action={<Btn icon={Plus} onClick={openAdd}>สร้างใบส่ง</Btn>} />
      <div className="space-y-3">
        {shipments.map(s => (
          <Card key={s.id} className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: C.blueBg }}><Truck size={18} style={{ color: C.blue }} /></div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap"><span className="font-semibold text-sm">{s.id}</span><Badge s={s.status} /></div>
                <div className="text-xs mt-0.5" style={{ color: C.taupe }}>{s.order} · {s.cust}</div>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className="text-xs px-2 py-1 rounded-lg" style={{ background: C.cream }}>{s.carrier}</span>
                  {s.track !== "—" ? (
                    <span className="text-xs font-mono px-2 py-1 rounded-lg" style={{ background: C.goldBg, color: "#8a6d1f" }}>{s.track}</span>
                  ) : (
                    <button onClick={() => makeTrack(s.id)} className="text-xs px-3 py-1 rounded-lg font-medium" style={{ background: C.gold, color: "#fff" }}>+ สร้างเลขแทร็กกิ้ง</button>
                  )}
                </div>
              </div>
              {canEdit && <IconBtn icon={Trash2} color={C.red} onClick={() => setDel(s)} />}
            </div>
          </Card>
        ))}
        {shipments.length === 0 && <div className="text-sm text-center py-8" style={{ color: C.taupe }}>ยังไม่มีใบส่ง</div>}
      </div>
      <Card className="p-4 mt-4">
        <div className="font-bold text-sm mb-2">ขนส่งที่รองรับ</div>
        <div className="flex gap-2 flex-wrap">{carriers.map(c => <span key={c} className="text-xs px-3 py-1.5 rounded-lg" style={{ background: C.cream }}>{c}</span>)}</div>
      </Card>
      {form && (
        <FormModal
          title="สร้างใบส่ง"
          fields={shipFields(false)}
          initial={form}
          onClose={() => setForm(null)}
          onSubmit={async (data) => { await saveEntity("shipments", { ...data, track: "—", status: "รอสร้างเลข" }, null); setForm(null); }}
        />
      )}
      {del && <ConfirmDelete name={`ใบส่ง ${del.id}`} onClose={() => setDel(null)} onConfirm={async () => { await deleteEntity("shipments", del.id); setDel(null); }} />}
    </div>
  );
}

/* ============ 7. RENTALS ============ */
function Rentals({ rentals, advanceRental, saveEntity, deleteEntity, loadAll, canEdit, me, customers, products = [], title="จองชุดเช่า", addLabel="จองชุด" }) {
  const [view, setView] = useState("board");
  const [statusDialog, setStatusDialog] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const statuses = RENTAL_STATUS;
  const views = [["board", "บอร์ด", LayoutGrid], ["calendar", "ปฏิทิน", CalIcon], ["list", "รายการ", List]];
  // ลูกค้าเห็นเฉพาะการเช่าของตัวเอง
  const visible = canEdit ? rentals : rentals.filter(r => me && (r.cust.includes(me.name) || me.name.includes(r.cust)));
  const cards=groupRentalCards<any>(visible);
  const openAdd = () => setForm({ mode: "add", data: { id: genId("R-"), status: "จองแล้ว" } });
  const openEdit = (r) => setForm({ mode: "edit", data: r });
  const renderRentalCard = (r) => (
    <Card key={r.id} className="p-3">
      <div className="flex items-start justify-between gap-1">
        <div className="text-sm font-medium leading-snug break-words min-w-0">{r.item}</div>
        {canEdit && <div className="flex gap-1 shrink-0">
          <IconBtn icon={Pencil} onClick={() => openEdit(r)} />
          <IconBtn icon={Trash2} color={C.red} onClick={() => setDel(r)} />
        </div>}
      </div>
      <div className="text-xs mt-1" style={{ color: C.taupe }}>{r.cust}</div>
      {r.extraItems.map(extra => <div key={extra.id} className="text-xs mt-2 rounded-lg p-2" style={{ background: C.cream }}>
        <span>{extra.item}</span>
        {canEdit && <button type="button" onClick={() => openEdit(extra)} className="underline ml-2">แก้ไข</button>}
      </div>)}
      {canEdit && <button onClick={() => setReceipt(r)} className="flex items-center gap-1 text-xs mt-2 underline"><Printer size={13} />ใบเสร็จ / สรุปค่าเช่า</button>}
      {r.paymentSlip && <a href={r.paymentSlip} target="_blank" rel="noreferrer" className="inline-block text-xs underline mt-2" style={{ color: C.gold }}>ดูใบบิล / สลิปลูกค้า</a>}
      <div className="flex items-center gap-1 text-xs mt-1.5" style={{ color: C.taupe }}><Clock size={11} />{r.start} → {r.end}</div>
      {canEdit && !["คืนแล้ว", "เกินกำหนด"].includes(r.status) && <button onClick={async () => {
        for (const member of r.groupMembers) await advanceRental(member.id);
      }} className="mt-2 w-full text-xs py-1.5 rounded-lg font-medium" style={{ background: C.cream, color: C.charcoal }}>เลื่อนสถานะถัดไป →</button>}
    </Card>
  );
  return (
    <div>
      <PageHead title={title} sub={`${cards.length} รายการเช่า`} action={canEdit ? <Btn icon={Plus} onClick={openAdd}>{addLabel}</Btn> : null} />
      {canEdit&&<RentalLoyaltyManagement rentals={rentals} onChange={()=>void loadAll()}/>}
      <div className="flex gap-2 mb-4">
        {views.map(([id, label, Icon]) => (
          <button key={id} onClick={() => setView(id)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium" style={{ background: view === id ? C.gold : "#fff", color: view === id ? "#fff" : C.charcoal, border: "1px solid " + (view === id ? C.gold : C.line) }}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>

      {view === "board" && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {statuses.map(st => {
            const [fg, bg] = statusColor(st);
            const items = cards.filter(r => r.status === st);
            return (
              <div key={st} className="shrink-0 w-60">
                <div className="flex items-center gap-2 mb-2 px-1">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: fg }} />
                  <span className="font-semibold text-sm">{st}</span>
                  <span className="text-xs ml-auto px-1.5 rounded" style={{ background: bg, color: fg }}>{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.slice(0, 3).map(renderRentalCard)}
                  {items.length > 3 && <button type="button" onClick={() => setStatusDialog(st)}
                    className="w-full rounded-xl border p-3 text-sm font-medium"
                    style={{ borderColor: fg, background: bg, color: fg }}>
                    ดูทั้งหมด {items.length} รายการ · อีก {items.length - 3} รายการ
                  </button>}
                  {items.length === 0 && <div className="text-xs text-center py-4 rounded-xl border border-dashed" style={{ color: C.taupe, borderColor: C.line }}>ว่าง</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {statusDialog && <Modal title={`${statusDialog} · ${cards.filter(r => r.status === statusDialog).length} รายการ`} wide onClose={() => setStatusDialog(null)}>
        <div className="space-y-3">{cards.filter(r => r.status === statusDialog).map(renderRentalCard)}</div>
        {cards.every(r => r.status !== statusDialog) && <p className="text-sm text-center py-4" style={{ color: C.taupe }}>ไม่มีรายการในสถานะนี้</p>}
      </Modal>}

      {view === "calendar" && <RentalCalendar rentals={visible} onEdit={canEdit ? openEdit : undefined} />}

      {view === "list" && (
        <Card className="overflow-hidden">
          {cards.map((r, i, arr) => (
            <div key={r.id} className="flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: i < arr.length - 1 ? "1px solid " + C.line : "none" }}>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: C.cream }}><Shirt size={16} style={{ color: C.taupe }} /></div>
              <div className="flex-1 min-w-0"><div className="text-sm font-medium truncate">{r.item}</div>{r.extraItems.map(extra=><div key={extra.id} className="text-xs mt-1" style={{color:C.taupe}}>{extra.item}{canEdit&&<button type="button" className="underline ml-2" onClick={()=>openEdit(extra)}>แก้ไข</button>}</div>)}<div className="text-xs" style={{ color: C.taupe }}>{r.id} · {r.cust} · {r.start}→{r.end}</div></div>
              <Badge s={r.status} />
              {canEdit && <button onClick={() => setReceipt(r)} className="text-xs underline shrink-0" aria-label={`ใบเสร็จ ${r.id}`}><Printer size={16} /></button>}
              {r.paymentSlip&&<a href={r.paymentSlip} target="_blank" rel="noreferrer" className="text-xs underline shrink-0" style={{color:C.gold}}>ดูบิล / สลิป</a>}
              {canEdit && (
                <div className="flex gap-1 shrink-0">
                  <IconBtn icon={Pencil} onClick={() => openEdit(r)} />
                  <IconBtn icon={Trash2} color={C.red} onClick={() => setDel(r)} />
                </div>
              )}
            </div>
          ))}
        </Card>
      )}

      {form && (
        <FormModal
          title={form.mode === "add" ? "สร้างรายการเช่า" : "แก้ไขการเช่า"}
          fields={rentalFields(form.mode === "edit")}
          initial={form.data}
          customers={customers}
          products={products.filter(p => p.type === "เช่า" || p.type === "ทั้งคู่")}
          onClose={() => setForm(null)}
          onSubmit={async (data) => { await saveEntity("rentals", data, form.mode === "edit" ? form.data.id : null); setForm(null); }}
        />
      )}
      {receipt && <RentalReceipt rental={receipt} onClose={() => setReceipt(null)} />}
      {del && <ConfirmDelete name={del.item} onClose={() => setDel(null)} onConfirm={async () => { await deleteEntity("rentals", del.id); setDel(null); }} />}
    </div>
  );
}

function RentalReceipt({ rental, onClose }) {
  const issuedOn = new Intl.DateTimeFormat('th-TH', {timeZone:'Asia/Bangkok',dateStyle:'long'}).format(new Date());
  const receipt = rentalReceipt(rental, issuedOn);
  const print = () => openPrintWindow(`${receipt.title} ${rental.id}`, receipt.html);
  return <Modal title={receipt.title} onClose={onClose} wide>
    <div className="rental-receipt-preview" dangerouslySetInnerHTML={{__html:receipt.html}} />
    <style>{`.rental-receipt-preview .wrap{max-width:420px;margin:auto}.rental-receipt-preview .box{padding:16px;border:1px solid #EAE2D4;border-radius:12px}.rental-receipt-preview .row{display:flex;justify-content:space-between;gap:16px;font-size:13px;margin:8px 0;overflow-wrap:anywhere}.rental-receipt-preview .center{text-align:center}.rental-receipt-preview .line{border-top:1px solid #EAE2D4;margin:12px 0}.rental-receipt-preview .muted{color:#776b62}`}</style>
    <div className="flex gap-2 mt-4"><Btn icon={Printer} onClick={print}>พิมพ์</Btn><Btn icon={Download} variant="outline" onClick={print}>บันทึก PDF</Btn></div>
    <p className="text-xs mt-2" style={{color:C.taupe}}>บันทึก PDF: เลือก “บันทึกเป็น PDF” ในหน้าต่างพิมพ์</p>
  </Modal>;
}

const LAUNDRY_FLOW = ["รอดำเนินการ", "กำลังดำเนินการ", "รอซ่อม", "เสร็จแล้ว"];
function Laundry({ laundry = [], saveEntity, deleteEntity, products = [] }) {
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [filter, setFilter] = useState("ทั้งหมด");
  const filters = ["ทั้งหมด", "ซัก", "ซ่อม"];

  const visible = filter === "ทั้งหมด" ? laundry : laundry.filter(l => l.type === filter);
  const washCount = laundry.filter(l => l.type === "ซัก").length;
  const repairCount = laundry.filter(l => l.type === "ซ่อม").length;
  const doing = laundry.filter(l => l.status !== "เสร็จแล้ว").length;
  const totalCost = laundry.reduce((s, l) => s + (l.cost || 0), 0);

  const openAdd = () => setForm({ mode: "add", data: { id: genId("LR-"), type: "ซัก", status: "รอดำเนินการ", date: todayTH() } });
  const openEdit = (l) => setForm({ mode: "edit", data: l });
  // เลื่อนสถานะถัดไปอย่างรวดเร็ว
  const advance = async (l) => {
    const i = LAUNDRY_FLOW.indexOf(l.status);
    if (i < 0 || i >= LAUNDRY_FLOW.length - 1) return;
    await saveEntity("laundry", { status: LAUNDRY_FLOW[i + 1] }, l.id);
  };

  return (
    <div>
      <PageHead title="ซัก-ซ่อม" sub={`${laundry.length} รายการ · กำลังดำเนินการ ${doing}`} action={<Btn icon={Plus} onClick={openAdd}>เพิ่มรายการ</Btn>} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card className="p-4"><div className="flex items-center gap-2 text-xs" style={{ color: C.taupe }}><Droplets size={14} style={{ color: C.blue }} />งานซัก</div><div className="text-lg md:text-xl font-bold mt-1" style={{ color: C.blue }}>{washCount}</div></Card>
        <Card className="p-4"><div className="flex items-center gap-2 text-xs" style={{ color: C.taupe }}><Wrench size={14} style={{ color: C.red }} />งานซ่อม</div><div className="text-lg md:text-xl font-bold mt-1" style={{ color: C.red }}>{repairCount}</div></Card>
        <Card className="p-4"><div className="flex items-center gap-2 text-xs" style={{ color: C.taupe }}><Clock size={14} style={{ color: C.gold }} />ค้างดำเนินการ</div><div className="text-lg md:text-xl font-bold mt-1" style={{ color: C.gold }}>{doing}</div></Card>
        <Card className="p-4"><div className="flex items-center gap-2 text-xs" style={{ color: C.taupe }}><Coins size={14} style={{ color: C.charcoal }} />ค่าใช้จ่ายรวม</div><div className="text-lg md:text-xl font-bold mt-1">{baht(totalCost)}</div></Card>
      </div>
      <div className="flex gap-2 mb-4">
        {filters.map(f => (
          <button key={f} onClick={() => setFilter(f)} className="px-3.5 py-2 rounded-xl text-sm font-medium" style={{ background: filter === f ? C.gold : "#fff", color: filter === f ? "#fff" : C.charcoal, border: "1px solid " + (filter === f ? C.gold : C.line) }}>{f}</button>
        ))}
      </div>
      <Card className="overflow-hidden">
        {visible.length === 0 && <div className="text-sm text-center py-8" style={{ color: C.taupe }}>ยังไม่มีรายการ</div>}
        {visible.map((l, i, arr) => {
          const [fg, bg] = statusColor(l.type);
          return (
            <div key={l.id} className="flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: i < arr.length - 1 ? "1px solid " + C.line : "none" }}>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: bg }}>
                {l.type === "ซ่อม" ? <Wrench size={16} style={{ color: fg }} /> : <Droplets size={16} style={{ color: fg }} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{l.item}</div>
                <div className="text-xs" style={{ color: C.taupe }}>{l.id}{l.code ? " · " + l.code : ""} · {l.date || "—"}{l.owner ? " · " + l.owner : ""}{l.cost ? " · " + baht(l.cost) : ""}</div>
              </div>
              <Badge s={l.status} />
              {l.status !== "เสร็จแล้ว" && (
                <button onClick={() => advance(l)} title="เลื่อนสถานะถัดไป" className="text-xs px-2 py-1.5 rounded-lg font-medium shrink-0" style={{ background: C.cream, color: C.charcoal }}>ถัดไป →</button>
              )}
              <div className="flex gap-1 shrink-0">
                <IconBtn icon={Pencil} onClick={() => openEdit(l)} />
                <IconBtn icon={Trash2} color={C.red} onClick={() => setDel(l)} />
              </div>
            </div>
          );
        })}
      </Card>
      {form && (
        <FormModal
          title={form.mode === "add" ? "เพิ่มรายการซัก-ซ่อม" : "แก้ไขรายการซัก-ซ่อม"}
          fields={laundryFields(form.mode === "edit")}
          initial={form.data}
          products={products.filter(p => !p.importedAustralia)}
          onClose={() => setForm(null)}
          onSubmit={async (data) => { await saveEntity("laundry", data, form.mode === "edit" ? form.data.id : null); setForm(null); }}
        />
      )}
      {del && <ConfirmDelete name={del.item} onClose={() => setDel(null)} onConfirm={async () => { await deleteEntity("laundry", del.id); setDel(null); }} />}
    </div>
  );
}

/* ============ 8. ACCOUNTING ============ */

// รายชื่อพนักงานที่เบิก/โอนเงินได้ (ผู้ใช้กำหนดเอง) — เพิ่มชื่อใหม่ที่นี่
const PAYER_NAMES = ["Eupeve", "Namtan", "Mook"];

// ฟอร์ม "บันทึกการโอนคืนเงินสำรองจ่าย" — บริษัทโอนคืนเป็นก้อน ครอบคลุมหลายรายการรวมกัน
const repayFields = (isEdit, names = []) => [
  bookField,
  { key: "id", label: "รหัสการโอนคืน", required: true, readOnly: isEdit, placeholder: "เช่น AR-3021" },
  { key: "date", label: "วันที่โอนคืน", placeholder: "เช่น 25 ก.ย. 69" },
  { key: "person", label: "โอนคืนให้ (พนักงานที่สำรองจ่าย)", type: "combo", options: names, placeholder: "พิมพ์ชื่อใหม่", required: true },
  { key: "amt", label: "จำนวนเงินที่โอนคืน (บาท) — ใส่สตางค์ได้", type: "number", required: true },
  { key: "note", label: "หมายเหตุ", placeholder: "เช่น โอนคืนค่าแต่งร้าน งวดที่ 1" },
  { key: "slips", label: "แนบสลิปโอนคืน (สูงสุด 5 รูป)", type: "images", max: 5 },
];

function Accounting({ txns: allTxns = [], repays: allRepays = [], saveEntity, deleteEntity }) {
  // เลือกเล่มบัญชี: Honey Studio / สินค้าไทย-ออส — ทุกอย่างในหน้านี้ (รายการ สรุป กราฟ สำรองจ่าย Export) คิดเฉพาะเล่มที่เลือก
  const [book, setBook] = useState("honey");
  const rawTxns = useMemo(() => allTxns.filter((t) => bookOf(t) === book), [allTxns, book]);
  const repays = allRepays.filter((r) => bookOf(r) === book);
  const bookName = bookLabel(book);
  // ยอดแต่ละเดือนไม่ปนกัน: คืนมัดจำนับเข้าเดือนที่รับมัดจำ (periodDate) — วันที่จริงของรายการยังแสดงตามเดิม
  const txns = useMemo(() => withDepositPeriod(rawTxns), [rawTxns]);
  const [accountSection, setAccountSection] = useState('ledger');
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [month, setMonth] = useState(""); // "" = ทุกเดือน
  const [pdfExporting, setPdfExporting] = useState(false);
  const [pdfExportError, setPdfExportError] = useState('');
  const [repayForm, setRepayForm] = useState(null); // ฟอร์มบันทึกการโอนคืนเงินสำรองจ่าย
  const [delRepay, setDelRepay] = useState(null);

  const monthKey = (t) => thMonthOf(t.periodDate || t.date)?.key || NO_MONTH;
  const byMonth = (t) => !month || monthKey(t) === month;

  const visible = txns.filter(byMonth);
  const sum = (arr, kind) => arr.filter((t) => t.type === kind).reduce((s, t) => s + t.amt, 0);
  const visibleSummary = accountingSummary(visible); // สูตรเดียวกับ PDF

  // ===== เงินสำรองจ่าย (เงินส่วนบุคคล) =====
  // ดูทั้งหมด ไม่อิงเดือนที่เลือก — ยอดค้างคืนต้องเห็นตลอด จะได้ไม่ลืมโอน
  const advTxns = txns.filter((t) => t.advance);
  const advTotal = advTxns.reduce((s, t) => s + t.amt, 0);       // เงินส่วนบุคคลที่สำรองจ่ายไป
  const repaidTotal = repays.reduce((s, r) => s + r.amt, 0);     // บริษัทโอนคืนแล้ว
  const advOwed = advTotal - repaidTotal;                        // คงเหลือต้องจ่ายคืน
  // รายการที่ติ๊กไว้ทั้งสองช่อง — เป็นไปไม่ได้ (เงินก้อนเดียวจะเป็นทั้งส่วนตัวและส่วนกลางพร้อมกันไม่ได้)
  // ส่วนใหญ่เป็นข้อมูลเก่าตอนที่ "โอนเรียบร้อย" ยังแปลว่า "โอนคืนแล้ว" → ให้เจ้าของร้านกดเลือกใหม่
  const conflictTxns = txns.filter((t) => t.advance && t.transferred);
  // แยกรายคน: สำรองไปเท่าไหร่ / ได้คืนแล้วเท่าไหร่ / ค้างเท่าไหร่
  const byPerson = (() => {
    const m = new Map();
    const get = (n) => { const k = n || "ไม่ระบุชื่อ"; if (!m.has(k)) m.set(k, { name: k, adv: 0, paid: 0, n: 0 }); return m.get(k); };
    advTxns.forEach((t) => { const x = get(t.payer); x.adv += t.amt; x.n += 1; });
    repays.forEach((r) => { get(r.person).paid += r.amt; });
    return [...m.values()].filter((x) => x.adv || x.paid).sort((a, b) => (b.adv - b.paid) - (a.adv - a.paid));
  })();

  // ===== สรุปรายเดือน =====
  const monthAsc = monthlyRows(txns);        // เก่า→ใหม่ สำหรับกราฟ
  const monthRows = [...monthAsc].reverse(); // ใหม่→เก่า สำหรับตาราง
  // มัดจำที่รับในเดือนนั้นแล้วยังไม่คืน (จับคู่รับ/คืนของรายการเช่าเดียวกัน ข้ามเดือนได้)
  const depHeldByMonth = depositDetail(txns).heldEntries.reduce((m, e) => { const k = monthKey(e); m[k] = (m[k] || 0) + (Number(e.amt) || 0); return m; }, {});

  // ===== รายชื่อให้เลือกในช่อง ผู้เบิก/ผู้โอน =====
  // รายชื่อหลักตายตัว (PAYER_NAMES) + ชื่ออื่นที่เคยกรอกไว้ในบัญชี (เผื่อข้อมูลเก่า) → สะกดตรงกันทุกครั้ง
  // กันซ้ำแบบไม่สนตัวพิมพ์เล็ก/ใหญ่ (เช่น "NamTan" กับ "Namtan" ถือเป็นคนเดียวกัน ไม่โชว์ซ้ำ)
  const seen = new Set(PAYER_NAMES.map((n) => n.toLowerCase()));
  const extraNames = [];
  txns.flatMap((t) => [t.payer, t.sender]).map((n) => String(n || "").trim()).forEach((n) => {
    if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); extraNames.push(n); }
  });
  const nameOptions = [...PAYER_NAMES, ...extraNames];
  // หมวด: มาตรฐาน + หมวดที่เคยกรอกไว้ (ไม่ซ้ำ)
  const catOptions = [...TXN_CATS, ...new Set(txns.map((t) => String(t.cat || "").trim()).filter((c) => c && !TXN_CATS.includes(c)))];

  const openAdd = () => setForm({ mode: "add", data: { id: genId("T-"), type: "in", date: todayTH(), book } });
  // periodDate ใช้จัดเดือนเท่านั้น ไม่ส่งไปบันทึก
  const openEdit = ({ periodDate, ...t }) => setForm({ mode: "edit", data: { ...t, book: bookOf(t) } });
  const openAddRepay = () => setRepayForm({ mode: "add", data: { id: genId("AR-"), date: todayTH(), book } });
  const pickMonth = (k) => setMonth((cur) => (cur === k ? "" : k));

  // ===== กดดูรายละเอียดรายเดือน (จากตาราง/กราฟสรุป) =====
  const [detailMonth, setDetailMonth] = useState(null);
  const detailTxns = detailMonth ? txns.filter((t) => monthKey(t) === detailMonth) : [];
  const detailSummary = accountingSummary(detailTxns);

  // ===== ส่งออก Excel — รายการชุดที่ส่งมา + สรุปรายเดือน =====
  const exportRows = (list, label) => {
    const s = accountingSummary(list); // สูตรเดียวกับหน้าเว็บและ PDF
    const rows = list.map((t) => {
      const dep = isDepositEntry(t);
      return {
      "รหัส": t.id, "วันที่": t.date, "รายละเอียด": t.desc, "หมวด": t.cat,
      "ประเภท": dep ? (t.type === "in" ? "รับมัดจำ" : "คืนมัดจำ") : t.type === "in" ? "รายรับ" : "รายจ่าย",
      "รายรับ": !dep && t.type === "in" ? t.amt : "", "รายจ่าย": !dep && t.type === "out" ? t.amt : "",
      "มัดจำ": dep ? (t.type === "in" ? t.amt : -t.amt) : "",
      "ผู้เบิก": t.payer || "", "ผู้โอน": t.sender || "", "ชื่อบัญชี/ผู้รับเงิน": t.payee || "", "เลขบัญชี/พร้อมเพย์": t.account || "",
      "แหล่งเงิน": t.advance ? "เงินส่วนบุคคล (สำรองจ่าย)" : t.transferred ? "เงินส่วนกลางบริษัท" : t.cashAtShop ? "เงินสดที่ร้าน" : "",
      "สลิป-เงินส่วนบุคคล (ลิงก์)": parseUrls(t.slipsAdvance).join("\n"),
      "สลิป-เงินส่วนกลาง (ลิงก์)": parseUrls(t.slipsTransfer).join("\n"),
      "สลิปอื่นๆ (ลิงก์)": parseUrls(t.slips).join("\n"),
      };
    });
    rows.push({ "รหัส": "", "วันที่": "", "รายละเอียด": "รวม", "หมวด": "", "ประเภท": "", "รายรับ": s.income, "รายจ่าย": s.expense, "มัดจำ": s.depositHeld, "ผู้เบิก": "", "ผู้โอน": "", "ชื่อบัญชี/ผู้รับเงิน": `คงเหลือสุทธิ ${s.net}`, "เลขบัญชี/พร้อมเพย์": "", "แหล่งเงิน": "", "สลิป-เงินส่วนบุคคล (ลิงก์)": "", "สลิป-เงินส่วนกลาง (ลิงก์)": "", "สลิปอื่นๆ (ลิงก์)": "" });
    // สรุปยอดท้ายรายงาน — เหมือน PDF
    const totalsSheet = [
      { "รายการ": "ร้านได้เงินจริง (กำไรของร้าน) = รายรับ − รายจ่าย ไม่นับมัดจำ", "บาท": s.shopNet },
      { "รายการ": "   รายรับของร้าน", "บาท": s.income },
      { "รายการ": "   รายจ่ายของร้าน", "บาท": s.expense },
      ...(() => {
        const d = depositDetail(list);
        return [
          { "รายการ": `เงินมัดจำลูกค้า (ไม่ใช่เงินของร้าน) — รับมัดจำ (${d.receivedCount} รายการ)`, "บาท": s.depositReceived },
          { "รายการ": `   คืนแล้ว (${d.refundedThisCount} รายการ)`, "บาท": d.refundedThis },
          { "รายการ": `   ยังไม่คืน${d.heldNames.length ? ` (${d.heldNames.join(", ")})` : ""}`, "บาท": d.held },
          ...(d.prevRefund > 0 ? [{ "รายการ": `   คืนมัดจำที่รับไว้ก่อนช่วงนี้ (${d.prevNames.join(", ")})`, "บาท": d.prevRefund }] : []),
        ];
      })(),
      { "รายการ": "เงินเข้า-ออกจริงทั้งหมด (รวมมัดจำ)", "บาท": s.net },
    ];
    const summary = monthRows.map((r) => ({ "เดือน": r.key, "รายรับร้าน (ไม่รวมมัดจำ)": r.in, "รายจ่ายร้าน (ไม่รวมคืนมัดจำ)": r.out, "รับมัดจำ": r.depIn, "คืนมัดจำ": r.depOut, "มัดจำคงเหลือ": r.depIn - r.depOut, "คงเหลือสุทธิ": r.in - r.out + r.depIn - r.depOut, "จำนวนรายการ": r.n }));
    // ชีตสำรองจ่าย — หน้าตาเดียวกับสรุปที่ร้านทำในกูเกิลชีต
    const advSheet = [
      ...byPerson.map((p) => ({ "พนักงาน": p.name, "สำรองจ่าย (เงินส่วนบุคคล)": p.adv, "โอนคืนแล้ว": p.paid, "คงเหลือต้องจ่ายคืน": p.adv - p.paid, "จำนวนรายการ": p.n })),
      { "พนักงาน": "รวมทั้งหมด", "สำรองจ่าย (เงินส่วนบุคคล)": advTotal, "โอนคืนแล้ว": repaidTotal, "คงเหลือต้องจ่ายคืน": advOwed, "จำนวนรายการ": advTxns.length },
    ];
    const repaySheet = repays.map((r) => ({ "รหัส": r.id, "วันที่": r.date, "โอนคืนให้": r.person, "จำนวนเงิน": r.amt, "หมายเหตุ": r.note || "", "สลิป (ลิงก์)": parseUrls(r.slips).join("\n") }));
    exportExcel([
      { name: `บัญชี ${label}`.slice(0, 31), rows },
      { name: "สรุปยอด", rows: totalsSheet },
      { name: "รายละเอียดค่าใช้จ่าย", rows: [
        ...expenseBreakdown(list).flatMap((g) => [
          { "หมวด": g.cat, "วันที่": "", "รายละเอียด": `รวมหมวด (${g.items.length} รายการ · ${g.percent}%)`, "บาท": g.total },
          ...g.items.map((it) => ({ "หมวด": "", "วันที่": it.date, "รายละเอียด": it.desc, "บาท": it.amt })),
        ]),
        { "หมวด": "รวมค่าใช้จ่ายของร้าน", "วันที่": "", "รายละเอียด": "ไม่นับคืนมัดจำ", "บาท": s.expense },
      ] },
      { name: "สรุปรายเดือน", rows: summary },
      { name: "สรุปสำรองจ่าย", rows: advSheet },
      { name: "ประวัติโอนคืน", rows: repaySheet },
    ], `บัญชี-${bookName.replace(/\s+/g, "")}-${label.replace(/\s+/g, "")}.xlsx`);
  };
  const exportMonth = () => exportRows(visible, month || "ทั้งหมด");
  const pdfLabel = `บัญชี ${bookName} · ช่วงเวลา: ${month || 'ทั้งหมด'}`;
  const exportPdf = async () => {
    setPdfExporting(true);
    setPdfExportError('');
    try {
      const response = await fetch('/api/transactions/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: pdfLabel,
          // ส่งรายการคืนมัดจำของเดือนนี้ไปด้วย (อาจคืนเดือนถัดไป) เพื่อให้ PDF จับคู่รับ/คืนได้ครบ
          entries: visible.map(({ date, desc, cat, type, amt }) => ({ date, desc, cat, type, amt })),
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'ส่งออก PDF ไม่สำเร็จ');
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = `บัญชี-${bookName.replace(/\s+/g, '')}-${(month || 'ทั้งหมด').replace(/[\\/:*?"<>|\s]+/g, '')}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      setPdfExportError(error instanceof Error ? error.message : 'ส่งออก PDF ไม่สำเร็จ');
    } finally {
      setPdfExporting(false);
    }
  };

  return (
    <div>
      <PageHead title={`บัญชีรับจ่าย · ${bookName}`} sub="เลือกบัญชีที่ต้องการดูหรือบันทึก" action={accountSection === 'ledger' ? <Btn icon={Plus} onClick={openAdd}>เพิ่มรายการ</Btn> : null} />
      {/* เลือกเล่มบัญชี — แยกกันเด็ดขาด ยอดไม่ปนกัน */}
      <div role="tablist" aria-label="เลือกบัญชี" className="grid grid-cols-2 gap-2 mb-3">
        {ACCOUNT_BOOKS.map((b) => {
          const on = book === b.value;
          const n = allTxns.filter((t) => bookOf(t) === b.value).length;
          return (
            <button key={b.value} type="button" role="tab" aria-selected={on}
              onClick={() => { setBook(b.value); setMonth(""); setDetailMonth(null); if (b.value !== "honey" && accountSection === "cash") setAccountSection("ledger"); }}
              className="text-left rounded-2xl p-3 md:p-4 border-2 transition-colors"
              style={{ background: on ? C.charcoal : "#fff", color: on ? "#fff" : C.charcoal, borderColor: on ? C.charcoal : C.line }}>
              <span className="flex items-center gap-2 font-bold text-sm md:text-base">{b.value === "honey" ? <Shirt size={18} /> : <ShoppingBag size={18} />}{b.label}</span>
              <span className="block text-xs mt-0.5" style={{ opacity: .75 }}>{b.sub} · {n} รายการ</span>
            </button>
          );
        })}
      </div>
      <nav aria-label="เลือกส่วนบัญชี" className={`grid grid-cols-2 ${book === "honey" ? "md:grid-cols-4" : "md:grid-cols-3"} gap-2 mb-5`}>
        {[
          ['ledger', 'รายรับ–รายจ่าย', `รายการรับจ่ายของ ${bookName}`, BarChart3],
          // เงินสดที่ร้าน = ลิ้นชักเงินสดหน้าร้าน Honey Studio เท่านั้น
          ...(book === "honey" ? [['cash', 'เงินสดที่ร้าน', 'เงินเข้า ออก และยอดเงินสด', Wallet]] : []),
          ['advances', 'เงินสำรองจ่าย', 'ยอดค้างคืนและประวัติโอนคืน', Users],
          ['monthly', 'สรุปรายเดือน', 'กราฟและยอดรวมแต่ละเดือน', CalIcon],
        ].map(([key, label, description, Icon]) => (
          <button key={key} type="button" aria-current={accountSection === key ? 'page' : undefined}
            onClick={() => { setAccountSection(key); setDetailMonth(null); }}
            className="text-left rounded-xl border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: accountSection === key ? C.goldBg : 'white', borderColor: accountSection === key ? C.gold : C.line, color: C.charcoal }}>
            <span className="flex items-center gap-2 text-sm font-bold"><Icon size={18} />{label}</span>
            <span className="block text-sm mt-1" style={{ color: C.taupe }}>{description}</span>
          </button>
        ))}
      </nav>
      {accountSection === 'cash' && book === "honey" && <CashBook />}

      {accountSection === 'ledger' && <>
      {/* เลือกเดือน + ส่งออก */}
      <Card className="p-3 mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium" style={{ color: C.taupe }}>ดูเดือน</span>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="py-2 px-3 text-sm rounded-xl border outline-none bg-white" style={{ borderColor: C.line }}>
            <option value="">ทุกเดือน</option>
            {monthRows.map((r) => <option key={r.key} value={r.key}>{r.key} ({r.n} รายการ)</option>)}
          </select>
          {month && <button onClick={() => setMonth("")} className="px-2.5 py-2 rounded-xl text-xs font-medium" style={{ background: C.cream, color: C.charcoal }}>ดูทุกเดือน</button>}
          <span className="text-xs ml-auto" style={{ color: C.taupe }}>{visible.length} รายการ</span>
          <Btn icon={Download} variant="outline" size="sm" onClick={exportMonth}>Export Excel{month ? ` (${month})` : " (ทั้งหมด)"}</Btn>
          <Btn icon={Download} variant="outline" size="sm" disabled={pdfExporting} onClick={exportPdf}>{pdfExporting ? 'กำลังสร้าง PDF…' : `Export PDF${month ? ` (${month})` : " (ทั้งหมด)"}`}</Btn>
        </div>
        {pdfExportError && <p role="alert" className="mt-2 text-sm text-red-700">{pdfExportError}</p>}
      </Card>

      <div className="mb-3">
        <AccountSummaryCards s={visibleSummary} entries={visible} />
      </div>

      </>}

      {accountSection === 'advances' && <>
      {/* เตือนรายการที่ยังติ๊กค้างไว้ทั้งสองช่อง — ยอดสำรองจ่ายจะเพี้ยนจนกว่าจะเลือกอย่างใดอย่างหนึ่ง */}
      {conflictTxns.length > 0 && (
        <Card className="p-3 mb-3" style={{ borderColor: C.gold, background: C.goldBg }}>
          <div className="flex items-start gap-2 text-sm">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" style={{ color: "#8a6d1f" }} />
            <div className="min-w-0">
              <div className="font-bold" style={{ color: "#8a6d1f" }}>มี {conflictTxns.length} รายการติ๊กไว้ทั้ง “ส่วนบุคคล” และ “เงินบริษัท”</div>
              <div className="text-xs mt-0.5" style={{ color: C.taupe }}>
                เงินก้อนเดียวเลือกได้อย่างเดียว — กดปุ่ม <b>ส่วนบุคคล</b> หรือ <b>เงินบริษัท</b> ที่ท้ายรายการเพื่อเลือกใหม่ (ตอนนี้ระบบนับเป็นเงินส่วนบุคคลไว้ก่อน)
              </div>
              <div className="text-xs mt-1" style={{ color: C.charcoal }}>
                {conflictTxns.map((t) => `${t.desc} ${baht(t.amt)}`).join(" · ")}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* ===== เงินสำรองจ่าย (เงินส่วนบุคคล) — นับทุกเดือน ไม่อิงเดือนที่เลือก ===== */}
      <div className="grid grid-cols-3 gap-3 mb-2">
        <Card className="p-4">
          <div className="flex items-start gap-1.5 text-xs" style={{ color: C.taupe }}><Wallet size={14} className="shrink-0 mt-0.5" style={{ color: C.gold }} /><span className="leading-tight">เงินส่วนบุคคล ที่สำรองจ่าย</span></div>
          <div className="text-[15px] sm:text-lg md:text-xl font-bold mt-1 break-words">{baht(advTotal)}</div>
          <div className="text-[10px] mt-0.5" style={{ color: C.taupe }}>{advTxns.length} รายการ</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-start gap-1.5 text-xs" style={{ color: C.taupe }}><CheckCircle2 size={14} className="shrink-0 mt-0.5" style={{ color: C.green }} /><span className="leading-tight">เงินส่งบริษัท คืนให้แล้ว</span></div>
          <div className="text-[15px] sm:text-lg md:text-xl font-bold mt-1 break-words" style={{ color: C.green }}>{baht(repaidTotal)}</div>
          <div className="text-[10px] mt-0.5" style={{ color: C.taupe }}>โอนคืน {repays.length} ครั้ง</div>
        </Card>
        <Card className="p-4" style={advOwed > 0 ? { borderColor: C.red, background: "#FDF6F6" } : undefined}>
          <div className="flex items-start gap-1.5 text-xs" style={{ color: C.taupe }}><AlertTriangle size={14} className="shrink-0 mt-0.5" style={{ color: advOwed > 0 ? C.red : C.taupe }} /><span className="leading-tight">คงเหลือ ต้องจ่ายคืน</span></div>
          <div className="text-[15px] sm:text-lg md:text-xl font-bold mt-1 break-words" style={{ color: advOwed > 0 ? C.red : C.taupe }}>{baht(advOwed)}</div>
          <div className="text-[10px] mt-0.5" style={{ color: C.taupe }}>{advOwed > 0 ? "ยังต้องโอนคืนพนักงาน" : advOwed < 0 ? "โอนคืนเกินยอด" : "คืนครบแล้ว"}</div>
        </Card>
      </div>

      {/* แยกรายคน + ปุ่มบันทึกการโอนคืน */}
      <Card className="p-3 mb-5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-sm font-bold">สรุปสำรองจ่ายรายคน</span>
          <Btn icon={Plus} variant="outline" size="sm" onClick={openAddRepay}>บันทึกการโอนคืน</Btn>
        </div>
        {byPerson.length === 0 ? (
          <div className="text-xs text-center py-4" style={{ color: C.taupe }}>ยังไม่มีรายการที่ติ๊ก “สำรองจ่าย — ใช้เงินส่วนบุคคล”</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] md:text-xs">
              <thead>
                <tr style={{ color: C.taupe }}>
                  <th className="text-left font-medium py-1.5">พนักงาน</th>
                  <th className="text-right font-medium py-1.5">สำรองจ่าย</th>
                  <th className="text-right font-medium py-1.5">โอนคืนแล้ว</th>
                  <th className="text-right font-medium py-1.5">คงเหลือ</th>
                </tr>
              </thead>
              <tbody>
                {byPerson.map((p) => (
                  <tr key={p.name} style={{ borderTop: "1px solid " + C.line }}>
                    <td className="py-2 font-medium whitespace-nowrap">{p.name}
                      <span className="md:hidden block font-normal text-[10px]" style={{ color: C.taupe }}>{p.n} รายการ</span>
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">{baht(p.adv)}</td>
                    <td className="py-2 text-right whitespace-nowrap" style={{ color: p.paid ? C.green : C.taupe }}>{baht(p.paid)}</td>
                    <td className="py-2 text-right font-bold whitespace-nowrap" style={{ color: p.adv - p.paid > 0 ? C.red : C.green }}>{baht(p.adv - p.paid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {/* ประวัติการโอนคืน */}
        {repays.length > 0 && (
          <div className="mt-3 pt-2" style={{ borderTop: "1px solid " + C.line }}>
            <div className="text-[11px] font-medium mb-1.5" style={{ color: C.taupe }}>ประวัติการโอนคืน ({repays.length} ครั้ง)</div>
            {repays.map((r) => (
              <div key={r.id} className="flex items-center gap-2 py-1.5" style={{ borderTop: "1px dashed " + C.line }}>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium">โอนคืน {r.person || "ไม่ระบุชื่อ"}</div>
                  <div className="text-[10px] break-words" style={{ color: C.taupe }}>{r.date}{r.note ? ` · ${r.note}` : ""}</div>
                  {parseUrls(r.slips).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {parseUrls(r.slips).map((u, i) => (
                        <a key={i} href={u} target="_blank" rel="noreferrer" title="สลิปโอนคืน" className="w-11 h-11 md:w-8 md:h-8 rounded-md overflow-hidden" style={{ background: C.cream, border: "2px solid " + C.green }}>
                          <img src={u} alt="สลิปโอนคืน" className="w-full h-full object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-xs font-bold shrink-0" style={{ color: C.green }}>{baht(r.amt)}</div>
                <IconBtn icon={Pencil} onClick={() => setRepayForm({ mode: "edit", data: r })} />
                <IconBtn icon={Trash2} color={C.red} onClick={() => setDelRepay(r)} />
              </div>
            ))}
          </div>
        )}
      </Card>

      </>}

      {accountSection === 'monthly' && <>
      {/* สรุปเดือนต่อเดือน */}
      <div className="mb-5">
        <Card className="p-4">
          <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-0.5 md:gap-2 mb-1">
            <span className="font-bold">สรุปเดือนต่อเดือน</span>
            <span className="text-[11px] md:text-xs" style={{ color: C.taupe }}>กดที่แท่งกราฟหรือแถวเดือน เพื่อดูรายการของเดือนนั้น</span>
          </div>
          {monthRows.length === 0 ? (
            <div className="text-sm text-center py-10" style={{ color: C.taupe }}>ยังไม่มีข้อมูล</div>
          ) : (
            <>
              <MonthlyChart rows={monthAsc} onPick={setDetailMonth} />
              {/* ตารางสรุป — บนมือถือย่อให้พอดีจอ (ซ่อนคอลัมน์ "รายการ" ไปอยู่ใต้ชื่อเดือนแทน) ไม่ต้องเลื่อนซ้าย-ขวา */}
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-[11px] md:text-xs md:min-w-[420px]">
                  <thead>
                    <tr style={{ color: C.taupe }}>
                      <th className="text-left font-medium py-1.5">เดือน</th>
                      <th className="text-right font-medium py-1.5">รายรับร้าน</th>
                      <th className="text-right font-medium py-1.5">รายจ่ายร้าน</th>
                      <th className="text-right font-medium py-1.5" style={{ color: DEP.fg }}>มัดจำยังไม่คืน</th>
                      <th className="text-right font-medium py-1.5">คงเหลือสุทธิ</th>
                      <th className="text-right font-medium py-1.5 hidden md:table-cell">รายการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthRows.map((r) => (
                      <tr key={r.key} onClick={() => setDetailMonth(r.key)} className="cursor-pointer hover:opacity-80" title="กดดูรายการของเดือนนี้"
                        style={{ borderTop: "1px solid " + C.line, background: month === r.key ? C.goldBg : "transparent" }}>
                        <td className="py-2 font-medium whitespace-nowrap" style={{ color: "#8a6d1f" }}>
                          {r.key} <ChevronRight size={12} className="inline -mt-0.5" />
                          <span className="md:hidden block font-normal text-[10px]" style={{ color: C.taupe }}>{r.n} รายการ</span>
                        </td>
                        <td className="py-2 text-right whitespace-nowrap" style={{ color: r.in ? C.green : C.taupe }}>{baht(r.in)}</td>
                        <td className="py-2 text-right whitespace-nowrap" style={{ color: r.out ? C.red : C.taupe }}>{baht(r.out)}</td>
                        <td className="py-2 text-right whitespace-nowrap" style={{ color: depHeldByMonth[r.key] ? DEP.fg : C.taupe, background: DEP.bg }} title={`รับมัดจำ ${baht(r.depIn)} · คืนมัดจำ ${baht(r.depOut)}`}>{baht(depHeldByMonth[r.key] || 0)}</td>
                        <td className="py-2 text-right font-semibold whitespace-nowrap" style={{ color: r.in - r.out + r.depIn - r.depOut >= 0 ? C.charcoal : C.red }}>{baht(r.in - r.out + r.depIn - r.depOut)}</td>
                        <td className="py-2 text-right hidden md:table-cell" style={{ color: C.taupe }}>{r.n}</td>
                      </tr>
                    ))}
                    <tr style={{ borderTop: "2px solid " + C.line }}>
                      <td className="py-2 font-bold whitespace-nowrap">รวมทั้งหมด
                        <span className="md:hidden block font-normal text-[10px]" style={{ color: C.taupe }}>{monthRows.reduce((s, r) => s + r.n, 0)} รายการ</span>
                      </td>
                      <td className="py-2 text-right font-bold whitespace-nowrap" style={{ color: C.green }}>{baht(monthRows.reduce((s, r) => s + r.in, 0))}</td>
                      <td className="py-2 text-right font-bold whitespace-nowrap" style={{ color: C.red }}>{baht(monthRows.reduce((s, r) => s + r.out, 0))}</td>
                      <td className="py-2 text-right font-bold whitespace-nowrap" style={{ color: DEP.fg, background: DEP.bg }}>{baht(depositDetail(txns).held)}</td>
                      <td className="py-2 text-right font-bold whitespace-nowrap">{baht(monthRows.reduce((s, r) => s + r.in - r.out + r.depIn - r.depOut, 0))}</td>
                      <td className="py-2 text-right font-bold hidden md:table-cell" style={{ color: C.taupe }}>{monthRows.reduce((s, r) => s + r.n, 0)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>
      </div>

      </>}

      {accountSection === 'ledger' && <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b font-bold text-sm flex items-center justify-between gap-2" style={{ borderColor: C.line }}>
          <span>รายการล่าสุด</span>
          <span className="text-xs font-normal" style={{ color: C.taupe }}>{visible.length} รายการ</span>
        </div>
        {visible.length === 0 && <div className="text-sm text-center py-10" style={{ color: C.taupe }}>ไม่พบรายการตามตัวกรองที่เลือก</div>}
        {visible.map((t, i, arr) => {
          const isDeposit = isDepositEntry(t);
          // ยอดเงิน + ปุ่มต่างๆ ใช้ซ้ำ 2 ที่ (จอใหญ่อยู่ขวาของแถว · มือถือลงมาอยู่บรรทัดล่าง)
          const amount = <span style={{ color: isDeposit ? DEP.fg : t.type === "in" ? C.green : C.red }}>{t.type === "in" ? "+" : "-"}{baht(t.amt)}</span>;
          // สลับ "แหล่งเงิน" ได้จากด้านนอกเลย ไม่ต้องเปิดฟอร์ม — เลือกได้อย่างเดียว ติ๊กอันหนึ่งอีกอันหลุดเอง
          const setSource = (src) => saveEntity("transactions", { advance: src === "person", transferred: src === "company", cashAtShop: src === "cash" }, t.id);
          const srcBtn = (src, label, on, color, bg) => (
            <button type="button" title={src === "cash" ? "เงินสดที่ร้าน" : src === "person" ? "จ่ายด้วยเงินส่วนบุคคล (บริษัทต้องโอนคืน)" : "จ่ายด้วยเงินส่วนกลางบริษัท (ไม่ต้องโอนคืน)"}
              onClick={() => setSource(on ? "" : src)} className="px-2 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0"
              style={{ background: on ? bg : C.cream, color: on ? color : C.taupe, border: "1px solid " + (on ? color : "transparent") }}>
              {label}
            </button>
          );
          const sourcePick = (
            <div className="flex items-center gap-1 shrink-0">
              {srcBtn("person", "ส่วนบุคคล", !!t.advance, C.red, "#FDECEC")}
              {srcBtn("company", "เงินบริษัท", !!t.transferred, C.green, C.greenBg)}
              {srcBtn("cash", "เงินสดที่ร้าน", !!t.cashAtShop, C.charcoal, C.goldBg)}
            </div>
          );
          return (
          <div key={t.id} className="px-3 md:px-4 py-3" style={{
            borderBottom: i < arr.length - 1 ? "1px solid " + C.line : "none",
            // แถบสีซ้ายบอกแหล่งเงิน — แดง = เงินส่วนบุคคล (ค้างคืน), เขียว = เงินส่วนกลางบริษัท
            borderLeft: isDeposit ? "4px solid #6a3fa0" : t.advance ? "4px solid " + C.red : t.transferred ? "4px solid " + C.green : "4px solid transparent",
            background: isDeposit ? "#F4EDFC" : t.advance ? "#FDF6F6" : "transparent",
          }}>
            <div className="flex items-start md:items-center gap-2.5 md:gap-3">
              <div className="w-8 h-8 md:w-9 md:h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: t.type === "in" ? C.greenBg : C.redBg }}>
                {t.type === "in" ? <ArrowUpRight size={16} style={{ color: C.green }} /> : <ArrowDownRight size={16} style={{ color: C.red }} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium flex items-center gap-1.5 flex-wrap">
                  {t.desc}
                  {t.auto && <span className="text-[9px] px-1.5 py-0.5 rounded" style={{ background: C.goldBg, color: "#8a6d1f" }}>AUTO</span>}
                  {isDeposit && <span className="text-[10px] px-2 py-0.5 rounded-full font-bold" style={{ background: "#6a3fa0", color: "#fff" }}>มัดจำ</span>}
                  {isDeposit && t.periodDate && t.periodDate !== t.date && <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: DEP.bg, color: DEP.fg }}>นับในเดือนที่รับมัดจำ ({t.periodDate})</span>}
                  {/* แท็กบอก "แหล่งเงิน" — อยู่ข้างชื่อรายการเลย เห็นชัดที่สุด */}
                  {t.advance && (
                    <span className="text-[11px] px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1 whitespace-nowrap text-white" style={{ background: C.red }}>
                      <AlertTriangle size={12} />สำรองจ่าย · เงินส่วนบุคคล
                    </span>
                  )}
                  {t.cashAtShop && <span className="text-xs px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1" style={{ background: C.goldBg, color: C.charcoal }}><Wallet size={12} />เงินสดที่ร้าน</span>}
                  {t.transferred && (
                    <span className="text-[11px] px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1 whitespace-nowrap" style={{ background: C.greenBg, color: C.green }}>
                      <CheckCircle2 size={12} />เงินส่วนกลางบริษัท
                    </span>
                  )}
                </div>
                {/* บนมือถือให้ข้อความขึ้นบรรทัดใหม่ได้ จะได้เห็นครบ (เดิมโดนตัดเหลือแค่วันที่) */}
                <div className="text-xs mt-0.5 break-words md:truncate" style={{ color: C.taupe }}>
                  {t.date} · {t.cat}
                  {t.payer ? ` · เบิกโดย ${t.payer}` : ""}
                  {t.sender && t.sender !== t.payer ? ` · โอนโดย ${t.sender}` : ""}
                  {t.payee ? ` → ${t.payee}` : ""}
                  {t.account ? ` (${t.account})` : ""}
                </div>
                {/* รูปบิล/สลิป — กดเปิดรูปเต็มในแท็บใหม่ · สีขอบบอกว่าเป็นของช่องไหน */}
                {(() => {
                  const sets = [
                    { urls: parseUrls(t.slipsAdvance), color: C.red, title: "บิล/สลิป — จ่ายด้วยเงินส่วนบุคคล" },
                    { urls: parseUrls(t.slipsTransfer), color: C.green, title: "บิล/สลิป — จ่ายด้วยเงินส่วนกลางบริษัท" },
                    { urls: parseUrls(t.slips), color: C.line, title: "บิล/สลิปอื่นๆ" },
                  ].filter((s) => s.urls.length);
                  if (!sets.length) return null;
                  return (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {sets.flatMap((s) => s.urls.map((u, i) => (
                        <a key={s.title + i} href={u} target="_blank" rel="noreferrer" title={s.title} className="w-11 h-11 md:w-8 md:h-8 rounded-md overflow-hidden" style={{ background: C.cream, border: "2px solid " + s.color }}>
                          <img src={u} alt={s.title} className="w-full h-full object-cover" />
                        </a>
                      )))}
                    </div>
                  );
                })()}
              </div>
              {/* จอใหญ่ — ยอดเงินและปุ่มอยู่ขวาของแถวเดียวกัน */}
              <div className="hidden md:flex items-center gap-3 shrink-0">
                <div className="font-bold text-sm">{amount}</div>
                {t.sourceRentalId ? <span className="text-xs" style={{color:C.taupe}}>แก้ไขที่รายการเช่า</span> : <>{sourcePick}<IconBtn icon={Pencil} onClick={() => openEdit(t)} /><IconBtn icon={Trash2} color={C.red} onClick={() => setDel(t)} /></>}
              </div>
            </div>
            {/* มือถือ — ยอดเงินและปุ่มลงมาอยู่บรรทัดล่าง ตัวใหญ่ กดง่าย ไม่เบียดกัน */}
            <div className="flex md:hidden items-center gap-2 mt-2 pt-2" style={{ borderTop: "1px dashed " + C.line }}>
              <div className="font-bold text-base">{amount}</div>
              <div className="ml-auto flex items-center gap-1.5">
                {t.sourceRentalId ? <span className="text-xs" style={{color:C.taupe}}>แก้ไขที่รายการเช่า</span> : <>{sourcePick}<IconBtn icon={Pencil} onClick={() => openEdit(t)} /><IconBtn icon={Trash2} color={C.red} onClick={() => setDel(t)} /></>}
              </div>
            </div>
          </div>
          );
        })}
      </Card>}
      {form && (
        <FormModal title={form.mode === "add" ? "เพิ่มรายการบัญชี" : "แก้ไขรายการบัญชี"} fields={txnFields(form.mode === "edit", nameOptions, catOptions)} initial={form.data} onClose={() => setForm(null)}
          onSubmit={async (data) => { await saveEntity("transactions", data, form.mode === "edit" ? form.data.id : null); setForm(null); }} />
      )}
      {del && <ConfirmDelete name={del.desc} onClose={() => setDel(null)} onConfirm={async () => { await deleteEntity("transactions", del.id); setDel(null); }} />}

      {repayForm && (
        <FormModal title={repayForm.mode === "add" ? "บันทึกการโอนคืนเงินสำรองจ่าย" : "แก้ไขการโอนคืน"} fields={repayFields(repayForm.mode === "edit", nameOptions)} initial={repayForm.data} onClose={() => setRepayForm(null)}
          onSubmit={async (data) => { await saveEntity("advance-repayments", data, repayForm.mode === "edit" ? repayForm.data.id : null); setRepayForm(null); }} />
      )}
      {delRepay && <ConfirmDelete name={`โอนคืน ${delRepay.person} ${baht(delRepay.amt)}`} onClose={() => setDelRepay(null)} onConfirm={async () => { await deleteEntity("advance-repayments", delRepay.id); setDelRepay(null); }} />}

      {/* หน้าต่างรายการของเดือนที่กดจากสรุป */}
      {detailMonth && (
        <Modal onClose={() => setDetailMonth(null)} title={`รายการเดือน ${detailMonth}`} wide>
          <div className="mb-3">
            <AccountSummaryCards s={detailSummary} compact entries={detailTxns} />
          </div>
          <div className="rounded-xl border overflow-hidden mb-3" style={{ borderColor: C.line }}>
            {detailTxns.length === 0 && <div className="text-sm text-center py-6" style={{ color: C.taupe }}>ไม่มีรายการ</div>}
            {detailTxns.map((t, i, arr) => (
              <div key={t.id} className="flex items-center gap-2.5 px-3 py-2.5" style={{ borderBottom: i < arr.length - 1 ? "1px solid " + C.line : "none", ...(isDepositEntry(t) ? { background: DEP.bg, borderLeft: "4px solid " + DEP.fg } : {}) }}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: t.type === "in" ? C.greenBg : C.redBg }}>
                  {t.type === "in" ? <ArrowUpRight size={14} style={{ color: C.green }} /> : <ArrowDownRight size={14} style={{ color: C.red }} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{t.desc}</div>
                  <div className="text-[11px] truncate" style={{ color: C.taupe }}>{t.date} · {t.cat}{t.payer ? ` · เบิกโดย ${t.payer}` : ""}{t.payee ? ` → ${t.payee}` : ""}</div>
                </div>
                <div className="font-bold text-sm shrink-0" style={{ color: isDepositEntry(t) ? DEP.fg : t.type === "in" ? C.green : C.red }}>{t.type === "in" ? "+" : "-"}{baht(t.amt)}</div>
                <IconBtn icon={Pencil} onClick={() => { setDetailMonth(null); openEdit(t); }} />
              </div>
            ))}
          </div>
          <div className="text-[11px] mb-3 text-right" style={{ color: C.taupe }}>{detailTxns.length} รายการ</div>
          <div className="flex gap-2">
            <Btn variant="outline" icon={Download} onClick={() => exportRows(detailTxns, detailMonth)}>Export เดือนนี้</Btn>
            <button onClick={() => { setMonth(detailMonth); setDetailMonth(null); }} className="flex-1 py-2.5 rounded-xl font-medium text-sm text-white" style={{ background: C.gold }}>ดูเดือนนี้ในหน้าหลัก</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ============ 9. REPORTS ============ */
function Reports({ products = [], orders = [], rentals = [], txns = [] }) {
  const [tab, setTab] = useState("ยอดขาย");
  const tabs = [["ยอดขาย", BarChart3], ["สตอกสินค้า", Boxes], ["การเงิน", Wallet]];

  // ===== คำนวณจากข้อมูลจริง =====
  // ยอดเช่า = คิดจากรายการ "จองชุดเช่า" จริง (ค่าเช่า + ค่าปรับล่าช้า + ค่าเสียหาย)
  // ไม่ใช้ออเดอร์ type="เช่า" เพราะหน้าคำสั่งซื้อสร้างได้แค่ type="ขาย" → เคยทำให้ตัวเลข 2 หน้าไม่ตรงกัน
  const rentRevenue = rentals.filter(r => !r.online || r.paymentStatus === 'ชำระแล้ว').reduce((s, r) => s + (r.fee || 0) + (r.fine || 0) + (r.damage || 0), 0);
  const sellRevenue = orders.filter(o => o.type === "ขาย").reduce((s, o) => s + (o.total || 0), 0);
  const salesData = [{ name: "เช่า", ยอดขาย: rentRevenue }, { name: "ขาย", ยอดขาย: sellRevenue }];
  // แยกชุด กับ สินค้าออส (กราฟหมวด = ชุดเท่านั้น · Excel แยกชีต)
  const dresses = products.filter(p => !p.importedAustralia);
  const ausProducts = products.filter(p => p.importedAustralia);
  const catReal = Object.entries(dresses.reduce((m, p) => { m[p.cat] = (m[p.cat] || 0) + 1; return m; }, {})).map(([name, value]) => ({ name, value }));
  const finSummary = accountingSummary(txns.filter((t) => bookOf(t) === "honey")); // สูตรเดียวกับหน้าบัญชีและ PDF · เฉพาะบัญชี Honey Studio
  const finReal = [
    { name: "รายรับร้าน", ยอด: finSummary.income },
    { name: "รายจ่ายร้าน", ยอด: finSummary.expense },
    { name: "มัดจำคงเหลือ", ยอด: finSummary.depositHeld },
    { name: "คงเหลือสุทธิ", ยอด: finSummary.net },
  ];

  const exportAll = () => exportExcel([
    { name: "สินค้า (ชุด)", rows: dresses.map(p => ({ รหัส: p.id, ชื่อ: p.name, หมวด: p.cat, ประเภท: p.type, "ค่าเช่า": p.rent, "ราคาขาย": p.sell, "สต็อกเช่า": p.stockRent, "สต็อกขาย": p.stockSell, สถานะ: p.status })) },
    { name: "สินค้าออส", rows: ausProducts.map(p => ({ รหัส: p.id, ชื่อ: p.name, หมวด: p.cat, "ขนาด": p.packageSize || "", "ราคาทุน": p.cost, "ราคาขาย": p.sell, "คงเหลือ": p.stockSell, "หน่วย": p.unit || "ชิ้น", "สต็อกขั้นต่ำ": p.minStock || 0, "วันหมดอายุ": p.expiryDate || "", สถานะ: p.status })) },
    { name: "คำสั่งซื้อ", rows: orders.map(o => ({ "เลขที่": o.id, "ลูกค้า": o.cust, ประเภท: o.type, รายการ: o.items, "ยอดรวม": o.total, สถานะ: o.status, "วันที่": o.date })) },
    { name: "การเช่า", rows: rentals.map(r => ({ "เลขที่": r.id, "ลูกค้า": r.cust, รายการ: r.item, "วันรับ": r.start, "วันคืน": r.end, สถานะ: r.status })) },
    { name: "บัญชี", rows: txns.map(t => ({ บัญชี: bookLabel(bookOf(t)), รหัส: t.id, "วันที่": t.date, รายละเอียด: t.desc, หมวด: t.cat, ประเภท: t.type === "in" ? "รายรับ" : "รายจ่าย", "จำนวนเงิน": t.amt })) },
  ], "honey-studio-รายงาน.xlsx");

  return (
    <div>
      <PageHead title="รายงาน" sub="วิเคราะห์ยอดขาย สตอก และการเงิน" action={<Btn icon={Download} variant="outline" onClick={exportAll}>ส่งออก Excel</Btn>} />
      <div className="flex gap-2 mb-4">
        {tabs.map(([t, Icon]) => (
          <button key={t} onClick={() => setTab(t)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium" style={{ background: tab === t ? C.gold : "#fff", color: tab === t ? "#fff" : C.charcoal, border: "1px solid " + (tab === t ? C.gold : C.line) }}><Icon size={15} />{t}</button>
        ))}
      </div>

      {tab === "ยอดขาย" && (
        <Card className="p-4">
          <div className="font-bold text-sm mb-3">รายได้ เช่า vs ขาย (เช่า=จากรายการจองชุดเช่า · ขาย=จากคำสั่งซื้อ)</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={salesData}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.line} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: C.taupe }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: C.taupe }} axisLine={false} tickLine={false} width={55} />
              <Tooltip />
              <Bar dataKey="ยอดขาย" fill={C.gold} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="text-xs text-center mt-2" style={{ color: C.taupe }}>รวมรายได้ {baht(rentRevenue + sellRevenue)} (เช่า {baht(rentRevenue)} · ขาย {baht(sellRevenue)})</div>
        </Card>
      )}

      {tab === "สตอกสินค้า" && (
        <Card className="p-4">
          <div className="font-bold text-sm mb-3">จำนวนสินค้าตามหมวด (จริง)</div>
          {catReal.length === 0 ? <div className="text-sm text-center py-6" style={{ color: C.taupe }}>ยังไม่มีสินค้า</div> : (
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={catReal} dataKey="value" nameKey="name" outerRadius={90} label>
                {catReal.map((e, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip /><Legend />
            </PieChart>
          </ResponsiveContainer>
          )}
        </Card>
      )}

      {tab === "การเงิน" && (
        <Card className="p-4">
          <div className="font-bold text-sm mb-3">รายรับ–รายจ่าย–คงเหลือ (จากบัญชีจริง)</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={finReal}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.line} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: C.taupe }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: C.taupe }} axisLine={false} tickLine={false} width={55} />
              <Tooltip />
              <Bar dataKey="ยอด" radius={[4, 4, 0, 0]}>
                {finReal.map((e, i) => <Cell key={i} fill={[C.green, C.red, DEP.fg, C.gold][i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4"><AccountSummaryCards s={finSummary} entries={txns} /></div>
        </Card>
      )}
    </div>
  );
}

/* ============ 10. USER MANAGEMENT ============ */
function UserMan({ users, me, saveEntity, deleteEntity }) {
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const perms = {
    "เจ้าของ": "เข้าถึงทุกอย่าง · จัดการผู้ใช้ได้ทั้งหมด",
    "ผู้ดูแลระบบ": "ทำได้ทุกอย่างเหมือนเจ้าของ (ลบบัญชีเจ้าของไม่ได้)",
    "พนักงานขาย": "งานขายหน้าร้าน + จัดการสต็อก (ไม่เห็นบัญชี/รายงาน)",
    "ลูกค้า": "ดูออเดอร์/การเช่าของตัวเอง · ติดตามสถานะ",
  };
  return (
    <div>
      <PageHead title="จัดการผู้ใช้งาน" sub="กำหนดสิทธิ์ตามบทบาท" action={<Btn icon={Plus} onClick={() => setForm({ mode: "add", data: { role: "พนักงานขาย" } })}>เพิ่มผู้ใช้</Btn>} />
      <div className="grid sm:grid-cols-2 gap-3 md:gap-4 mb-5">
        {users.map(u => {
          const Icon = ICONS[u.icon] || Users;
          const isSelf = me && u.email === me.email;
          // ผู้ดูแลระบบยุ่งกับบัญชีเจ้าของไม่ได้ (ทั้งแก้ไข/ลบ)
          const canManage = !(me?.role === "ผู้ดูแลระบบ" && u.role === "เจ้าของ");
          const canDelete = canManage && !isSelf;
          return (
            <Card key={u.email} className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: u.color + "22" }}><Icon size={22} style={{ color: u.color }} /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm">{u.name}{isSelf && <span className="ml-1 text-[10px]" style={{ color: C.taupe }}>(คุณ)</span>}</div>
                  <div className="text-xs" style={{ color: C.taupe }}>{u.email}</div>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full font-medium" style={{ background: u.color + "22", color: u.color }}>{u.role}</span>
                {canManage && <IconBtn icon={Pencil} onClick={() => setForm({ mode: "edit", data: u })} />}
                {canDelete && <IconBtn icon={Trash2} color={C.red} onClick={() => setDel(u)} />}
              </div>
              <div className="mt-3 pt-3 border-t text-xs" style={{ borderColor: C.line, color: C.taupe }}>{perms[u.role]}</div>
            </Card>
          );
        })}
      </div>

      {form && (
        <FormModal
          title={form.mode === "add" ? "เพิ่มผู้ใช้" : "แก้ไขผู้ใช้"}
          fields={userFields(form.mode === "edit")}
          initial={form.data}
          onClose={() => setForm(null)}
          onSubmit={async (data) => { await saveEntity("users", data, form.mode === "edit" ? form.data.id : null); setForm(null); }}
        />
      )}
      {del && <ConfirmDelete name={`${del.name} (${del.email})`} onClose={() => setDel(null)} onConfirm={async () => { await deleteEntity("users", del.id); setDel(null); }} />}
      <Card className="p-4">
        <div className="font-bold text-sm mb-3 flex items-center gap-1.5"><Shield size={15} style={{ color: C.gold }} />สิทธิ์การเข้าถึง</div>
        <div className="space-y-2">
          {Object.entries(perms).map(([role, p]) => (
            <div key={role} className="flex items-start gap-2 text-xs">
              <CheckCircle2 size={14} style={{ color: C.green }} className="mt-0.5 shrink-0" />
              <span><b>{role}:</b> <span style={{ color: C.taupe }}>{p}</span></span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
