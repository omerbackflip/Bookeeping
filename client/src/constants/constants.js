export const BOOKS_MODEL = 'books';
export const INVOICE_MODEL = 'invoices';
export const TABLE_MODEL = 'tables';
export const TABLE_IDS = Object.freeze({
    CATALOG: 99,
    USERS: 90,
    LAST_BACKUP: 110,
    LAST_BELA_IMPORT: 111,
    COMPANIES: 1,
    PROJECTS: 2,
    SUPPLIERS: 3,
    YEARS: 4,
    BANK_CARDS: 5,
    CARDS: 6,
    PAYMENT_TYPES: 7,
    BANK_ACCOUNTS: 9,
    YAZAMUT_CUSTOMERS: 20,
    BITZUIM_CUSTOMERS: 21,
    YAZAMUT_HOLDERS: 25,
    BITZUIM_SALARIES: 26,
});
export const REVENUE_MODEL = 'revenues';
export const HOLDER_MODEL = 'holders';
export const VAT_PERCENTAGE = 17;
import apiService from "../services/apiService";
import http from "../http-common";
import { viewGoogleDriveFile } from "../../../google/frontend";

export const INVOICE_MOBILE_HEADERS = [
    // { text: "G",            value: "group",         class: "hdr-styles",  groupable: false, align: "right"},	
    { text: "Supplier",         value: "supplier",          class: "mobile-headers",  groupable: false, width: "30%"},	
    { text: "Description",  value: "description",   class: "mobile-headers",  groupable: false,   align: "right", width: "60%"},
    { text: "Amount",       value: "amount",        class: "mobile-headers",  groupable: false,   align: "right", width: "10%"},
    // { text: "Act.",         value: "actions",           class: " mobile-headers",                   groupable: false}
];

export const SUMMARY_PROJECT_WEB_HEADERS = [
    { text: "תשלומים", value: "count", class: "hdr-styles", align: "right" },
    { text: "רווחיות", value: "profit", class: "hdr-styles", align: "right" },
    { text: "יחס הכנסות/הוצאות", value: "ratio", class: "hdr-styles", align: "right" },
    { text: "הפרשים", value: "balance", class: "hdr-styles", align: "right" },
    { text: "הכנסות", value: "revenue", class: "hdr-styles", align: "right" },
    { text: "הוצאות", value: "total", class: "hdr-styles", align: "right" },
    { text: "פרויקט", value: "project", class: "hdr-styles", align: "right" },
];

export const SUMMARY_PROJECT_MOBILE_HEADERS = [
    { text: "יחס", value: "ratio", class: "hdr-styles", align: "right" },
    { text: "הכנסות", value: "revenue", class: "hdr-styles", align: "right" },
    { text: "הוצאות", value: "total", class: "hdr-styles", align: "right" },
    { text: "פרויקט", value: "project", class: "hdr-styles", align: "right" },
];

export const SUMMARY_SUPPLIER_HEADERS = [
    // { text: "הוצאות כולל", value: "totalInclude", class: "hdr-styles", align: "right" },
    { text: "הוצאות ללא", value: "totalExclude", class: "hdr-styles", align: "right" },
    { text: "תקציב", value: "budget", class: "hdr-styles", align: "right" },
    { text: "שם ספק", value: "supplier", class: "hdr-styles", align: "right" },
];

export const INVOICE_WEB_HEADERS = [
    { text: "G",            value: "group",         class: 'hdr-styles',},
    { text: "Comp.",        value: "company",       class: 'hdr-styles',                                   width: "4%"},	
    { text: "Project",      value: "project",       class: 'hdr-styles',},
    { text: "Date",         value: "date",          class: 'hdr-styles',groupable: false},	
    { text: "Description",  value: "description",   class: 'hdr-styles',groupable: false,   align: "right", width: "15%"},
    { text: "Supplier",     value: "supplier",      class: 'hdr-styles',                    align: "right"},	
    { text: "Amount",       value: "amount",        class: 'hdr-styles',groupable: false,   align: "right"},
    { text: "Vat",          value: "vat",           class: 'hdr-styles',groupable: false,   align: "right"},
    { text: "Total",        value: "total",         class: 'hdr-styles',groupable: false,   align: "right"},
    { text: "Invoice ID",   value: "invoiceId",     class: 'hdr-styles',groupable: false,   align: "right"},
    { text: "Excel Rec ID", value: "excelRecID",    class: 'hdr-styles',groupable: false,                   width: "4%"},
    { text: "Payments",     value: "payments[0].payment",   class: 'hdr-styles',        groupable: false,   align: "right"},
    { text: "Remark",       value: "remark",        class: 'hdr-styles',    groupable: false,   align: "right", width: "30%"},
    // { text: "Act.",         value: "actions",       groupable: false,   },
    { text: "P",            value: "published",     class: 'hdr-styles',    groupable: false}
];

export const NEW_INVOICE = {
        id: null,
        company: "",
        project: "",
        description: "",
        published: false,
        amount: null,
        vat: null,
        total: null,
        group: "",
        date: new Date(),
        supplier: "",
        invoiceId: "",
        remark: "",
        excelRecID: null,
        year: null,
        payments: [],
        GDFileId: null,
        GDFileName: null,
};

export const HOLDER_HEADERS = [
    { text: "מס' דירה",       value: "flatId",        class: "hdr-styles",        groupable: false, width: "4%"},
    { text: "שם רוכש",   value: "holderName",    class: "mobile-headers",    groupable: false, width: "12%"},
    { text: "טלפון",        value: "phone",         class: "mobile-headers",    groupable: false, width: "8%"},
    { text: "תאריך חתימה",     value: "signDate",      class: "mobile-headers",    groupable: false, width: "7%"},
    { text: "מחיר חתימה",    value: "signPrice",     class: " mobile-headers",   groupable: false, width: "8%"},
    { text: "-2024",        value: "paidThrough2024", class: "mobile-headers",  groupable: false, width: "7%"},
    { text: "+2025",        value: "paidFrom2025",  class: "mobile-headers",    groupable: false, width: "7%"},
    { text: "הפרשי מע'מ",      value: "vatGap",        class: "mobile-headers",    groupable: false, width: "6%"},
    { text: "יתרה לתשלום", value: "remainingBalance", class: "mobile-headers", groupable: false, width: "12%"},
    { text: "שינויי דיירים", value: "buyerChanges", class: "mobile-headers",    groupable: false, width: "7%"},
    { text: "הערה",       value: "remark",        class: " mobile-headers",   groupable: false, width: "10%"},
    { text: "אימייל",        value: "email",         class: " mobile-headers",   groupable: false,   align: "left", width: "6%"},
];

export const navItems = [
    {icon: 'home', text: 'Invoice List', route: '/'},
    {icon: 'dashboard', text: 'Book List', route: '/bookingList/' },
    {icon: 'event', text: 'Table List', route: '/tableList'},
    {icon: 'link', text: 'Linked Books', route: '/linkedListTable'},
    {icon: 'link', text: 'Supplier Balance', route: '/supplierBalance'},
    {icon: 'event', text: 'Holder List', route: '/HoldersList'},
    {icon: 'folder', text: 'Import INVOICEs', route: null, import: 'INVOICES', onClick: 'runModal'},
    {icon: 'folder', text: 'Import Bella BOOKs', route: null, import: 'BOOKS', onClick: 'runModal'},
    {icon: 'folder', text: 'Import REVENUEs', route: null, import: 'REVENUES', onClick: 'runModal'},
    {icon: 'widgets', text: 'Synergy List', route: '/synergyList'},
    {icon: 'widgets', text: 'Project Summary', route: '/ProjectSummary'},
    {icon: 'widgets', text: 'Supplier Summary', route: '/SupplierSummary'},
    {icon: 'widgets', text: 'Revenues', route: '/RevenueList'},
    {icon: 'widgets', text: 'Forcast Payments', route: '/ForecastPayment'},
];

export const isMobile = () => {
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
        return true;
    } else {
        return false;
    }
};

export const loadTable = async (table_id, sort = { table_code: 1 }) => {
    try {
        const response = await apiService.clientGetEntities(TABLE_MODEL, { table_id, _sort: JSON.stringify(sort) });
        if (response.data.length > 0) {
            return (response.data)
            // return (response.data.map((code) => code.description))
        } else return (window.alert("Read Table no - " + table_id + " faild"))
    } catch (error) {
        console.log(error);
    }
};

export async function viewGDFile(fileId, modalDialogRef) {
  const apiBaseUrl = process.env.VUE_APP_API_URL
    .replace(/\/$/, '')
    .replace(/\/specific$/, '');

  return viewGoogleDriveFile(fileId, modalDialogRef, {
    http,
    apiBaseUrl,
  });
}

export const GOOGLE_PICKER_PARAMS = {
  folderId: process.env.VUE_APP_GOOGLE_INVOICE_FOLDER_ID,
  includeFolders: true
};
