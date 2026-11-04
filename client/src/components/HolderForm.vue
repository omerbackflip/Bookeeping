<template>
  <v-dialog v-model="dialogHolderForm" max-width="850" :fullscreen="$vuetify.breakpoint.xsOnly" scrollable :persistent="isLoading">
    <v-card class="holder-card" dir="rtl">
      <v-card-title class="holder-title">
        <span>{{ isNewHolder ? 'הוספת רוכש' : 'דירה ' + String(holder.flatId || '').padStart(2, '0') + ' · פרטי הרוכש' }}</span>
        <v-spacer />
        <v-btn icon :disabled="isLoading" aria-label="סגירה" @click="closeForm"><v-icon>mdi-close</v-icon></v-btn>
      </v-card-title>
      <v-card-text class="holder-body">
        <v-form :disabled="isLoading" @submit.prevent="saveHolder">
          <section class="holder-section" aria-label="פרטי הרוכש">
            <h2>פרטי הרוכש</h2>
            <v-row dense>
              <v-col cols="12" sm="3"><v-text-field v-model="holder.holderName" label="שם הרוכש" outlined dense hide-details="auto" /></v-col>
              <v-col cols="12" sm="2"><v-text-field v-model="holder.phone" label="טלפון" outlined dense hide-details="auto" /></v-col>
              <v-col cols="12" sm="4"><v-text-field v-model="holder.email" label="דוא״ל" type="email" outlined dense hide-details="auto" /></v-col>
              <v-col cols="12" sm="3">
                <v-dialog ref="dateDialog" v-model="dateModal" :return-value.sync="holder.signDate" persistent width="290px">
                  <template v-slot:activator="{ on, attrs }"><v-text-field :value="formattedSignDate" label="תאריך חתימת חוזה" readonly outlined dense hide-details="auto" append-icon="mdi-calendar" v-bind="attrs" v-on="on" /></template>
                  <v-date-picker v-model="holder.signDate" locale="he" scrollable>
                    <v-spacer /><v-btn text color="primary" @click="dateModal = false">ביטול</v-btn><v-btn text color="primary" @click="$refs.dateDialog.save(holder.signDate)">אישור</v-btn>
                  </v-date-picker>
                </v-dialog>
              </v-col>
              <v-col cols="12"><v-textarea v-model="holder.remark" label="הערות" outlined dense auto-grow rows="2" hide-details="auto" /></v-col>
            </v-row>
          </section>
          <section class="account-summary" aria-label="סיכום חשבון">
            <h2>סיכום חשבון</h2>
            <dl>
              <div><dt>מחיר החוזה</dt><dd>{{ money(holder.signPrice) }}</dd></div>
                <div v-for="period in paymentPeriods" :key="period.key" class="payment-period">
                  <dt><button type="button" class="period-toggle" :aria-expanded="expandedPeriods.includes(period.key) ? 'true' : 'false'" :aria-controls="'holder-period-' + period.key" @click="togglePeriod(period.key)">
                    <v-icon small>{{ expandedPeriods.includes(period.key) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon> {{ period.title }}
                  </button></dt>
                  <dd>{{ money(period.total) }}</dd>
                  <dd v-if="expandedPeriods.includes(period.key)" :id="'holder-period-' + period.key" class="period-entries">
                    <p v-if="!period.entries.length" class="empty-payments">אין תנועות להצגה</p>
                    <v-simple-table v-else dense class="payment-table">
                      <thead><tr><th>תאריך</th><th>תיאור</th><th>אסמכתא</th><th>סכום</th></tr></thead>
                      <tbody><tr v-for="(entry, index) in period.entries" :key="entry._id || index">
                        <td>{{ entry.asmchta_date | formatDate }}</td>
                        <td>{{ entry.pratim || '—' }}<span v-if="Number(entry.schum_hova) < 0" class="reversal-label"> · ביטול / קיזוז</span></td>
                        <td>{{ entry.asmacta1 || '—' }}</td><td :class="{ 'reversal-amount': Number(entry.schum_hova) < 0 }">{{ money(entry.schum_hova) }}</td>
                      </tr></tbody>
                    </v-simple-table>
                  </dd>
                </div>
                <div v-if="needsVatCalculation"><dt>הפרשי מע״מ</dt><dd>{{ money(summary.vatGap) }}</dd></div>
              <div class="summary-balance"><dt>{{ summary.balance < 0 ? 'יתרת זכות' : 'יתרה לתשלום' }}</dt><dd>{{ money(summary.balance == null ? null : Math.abs(summary.balance)) }}</dd></div>
            </dl>
          </section>
        </v-form>
        <section class="holder-payments" aria-label="שינויי דיירים">
          <div class="changes-heading">
            <h2>שינויי דיירים </h2>
            <strong class="payment-total">{{ money(holder.buyerChanges) }}</strong>
          </div>
          <p v-if="!changePayments.length" class="empty-payments">אין תנועות להצגה</p>
          <v-simple-table v-else dense class="payment-table">
            <thead><tr><th>תאריך</th><th>תיאור</th><th>אסמכתא</th><th>סכום</th></tr></thead>
            <tbody><tr v-for="(entry, index) in changePayments" :key="entry._id || index">
              <td>{{ entry.asmchta_date | formatDate }}</td>
              <td>{{ entry.pratim || '—' }}<span v-if="Number(entry.schum_hova) < 0" class="reversal-label"> · ביטול / קיזוז</span></td>
              <td>{{ entry.asmacta1 || '—' }}</td><td :class="{ 'reversal-amount': Number(entry.schum_hova) < 0 }">{{ money(entry.schum_hova) }}</td>
            </tr></tbody>
          </v-simple-table>
        </section>
        <v-alert v-if="message" type="error" dense class="mt-4">{{ message }}</v-alert>
      </v-card-text>
      <v-card-actions class="holder-actions">
        <v-btn color="primary" depressed :loading="isLoading" @click="saveHolder">{{ isNewHolder ? 'שמירת רוכש' : 'שמירת שינויים' }}</v-btn>
        <v-spacer /><v-btn text :disabled="isLoading" @click="closeForm">ביטול</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import { HOLDER_MODEL } from "../constants/constants";
import apiService from "../services/apiService";
import moment from "moment";
export default {
    name: "holder-form",
    filters: {
      formatDate(value) {
        return value ? moment(value).format("DD/MM/YYYY") : '';
      },
    },
    data() {
      return {
        dialogHolderForm: false,
        resolve: null,
        isLoading: false,
        isNewHolder: false,
        message: '',
        dateModal : false,
        holder: {},
        expandedPeriods: [],
      };
    },

    watch: {
      dialogHolderForm(value) {
        if (!value) this.finish(false);
      },
    },
    methods: {
      togglePeriod(key) {
        const index = this.expandedPeriods.indexOf(key);
        if (index < 0) this.expandedPeriods.push(key);
        else this.expandedPeriods.splice(index, 1);
      },
      finish(saved) {
        if (this.resolve) {
          const resolve = this.resolve;
          this.resolve = null;
          resolve(saved);
        }
      },
      closeForm() {
        if (this.isLoading) return;
        this.dateModal = false;
        this.dialogHolderForm = false;
        this.finish(false);
      },
      money(value) {
        if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return '—';
        return Number(value).toLocaleString('he-IL', { maximumFractionDigits: 0 }) + ' ₪';
      },
      open(holder, isNewHolder) {
        this.isNewHolder = isNewHolder;
        this.holder = { ...holder, signDate: holder.signDate ? moment(holder.signDate).format('YYYY-MM-DD') : null };
        this.expandedPeriods = [];
        this.message = '';
        this.dateModal = false;
        // Payment-period details start collapsed whenever a holder is opened.
        this.dialogHolderForm = true;
        return new Promise((resolve) => {
          this.resolve = resolve;
        });
      },

      async saveHolder() {
        try {
          this.message = '';
          this.isLoading = true
          let response = ''

          // Only persist fields that belong to the Holder model. Book totals and entries are read-only view data.
          const holderPayload = {
            project: this.holder.project,
            flatId: this.holder.flatId,
            holderName: this.holder.holderName,
            phone: this.holder.phone,
            signDate: this.holder.signDate,
            signPrice: this.holder.signPrice,
            email: this.holder.email,
            remark: this.holder.remark,
          };

          if (this.isNewHolder)  {
            response = await apiService.create(holderPayload, {model: HOLDER_MODEL});
          } else {
            response = await apiService.updateEntity({_id: this.holder._id}, holderPayload, { model: HOLDER_MODEL });
          } 
          if (response) {
            this.dialogHolderForm = false;
            this.isLoading =  false;
            this.finish(true);
          }
        } catch (error) {
          this.message = 'שמירת פרטי הרוכש נכשלה. ניתן לנסות שוב.';
          this.isLoading = false
        }
      },

    },

    computed: {
      formattedSignDate() {
        return this.holder.signDate && moment(this.holder.signDate).isValid() ? moment(this.holder.signDate).format('DD/MM/YYYY') : '';
      },
      needsVatCalculation() {
        return Boolean(this.holder.signDate) && moment(this.holder.signDate).isValid() && moment(this.holder.signDate).isBefore('2025-01-01', 'day');
      },
      summary() {
        if (this.holder.paid == null) return { paidThrough2024: null, paidFrom2025: null, vatGap: null, balance: null };
        const paidThrough2024 = Number(this.holder.paidThrough2024) || 0;
        const paidFrom2025 = Number(this.holder.paidFrom2025) || 0;
        const hasPrice = this.holder.signPrice !== '' && this.holder.signPrice != null && Number.isFinite(Number(this.holder.signPrice));
        const validDates = this.homePayments.every(entry => entry.asmchta_date && moment(entry.asmchta_date).isValid());
        const vatGap = this.needsVatCalculation && hasPrice && validDates
          ? Math.round(Math.max(0, Number(this.holder.signPrice) - paidThrough2024) / 1.17 * 0.01) : this.needsVatCalculation ? null : 0;
        return { paidThrough2024, paidFrom2025, vatGap, balance: hasPrice && vatGap !== null ? Number(this.holder.signPrice) - Number(this.holder.paid) + vatGap : null };
      },
      paymentPeriods() {
        if (!this.needsVatCalculation) return [{ key: 'all', title: 'סה״כ שולם עבור הדירה', total: this.holder.paid,
          entries: this.homePayments.slice().sort((a, b) => new Date(a.asmchta_date) - new Date(b.asmchta_date)) }];
        const dated = this.homePayments.filter(entry => entry.asmchta_date && moment(entry.asmchta_date).isValid());
        const sort = entries => entries.slice().sort((a, b) => new Date(a.asmchta_date) - new Date(b.asmchta_date));
        return [
          { key: '2024', title: 'שולם עד 31/12/2024', total: this.summary.paidThrough2024,
            entries: sort(dated.filter(entry => moment(entry.asmchta_date).isBefore('2025-01-01', 'day'))) },
          { key: '2025', title: 'שולם מ־01/01/2025', total: this.summary.paidFrom2025,
            entries: sort(dated.filter(entry => !moment(entry.asmchta_date).isBefore('2025-01-01', 'day'))) },
        ];
      },
      homePayments() {
        // Book debit entries are classified once in HoldersList and displayed here without editing.
        return this.holder.bookEntries
          ? this.holder.bookEntries.filter(bookEntry => bookEntry.paymentCategory === "Paid")
          : [];
      },
      changePayments() {
        return this.holder.bookEntries
          ? this.holder.bookEntries.filter(bookEntry => bookEntry.paymentCategory === "Buyer Changes")
          : [];
      },
    }
};
</script>

<style scoped>
.account-summary .payment-period { flex-wrap: wrap; }
.period-toggle { display: inline-flex; align-items: center; gap: 4px; text-align: right; border-radius: 4px; }
.period-toggle:focus-visible { outline: 2px solid #1976d2; outline-offset: 3px; }
.account-summary .period-entries { flex-basis: 100%; min-width: 0; white-space: normal; margin-top: 8px; }
.holder-card { text-align: right; }
.holder-title { border-bottom: 1px solid #e4e8ee; font-size: 20px; gap: 12px; }
.holder-body { padding: 24px !important; }
.holder-section { margin-bottom: 24px; }
.holder-card h2 { font-size: 16px; font-weight: 600; color: #25374b; margin: 0 0 16px; }
.holder-section .col { padding-top: 8px; padding-bottom: 8px; }
.account-summary { background: #f4f7fb; border: 1px solid #e1e8f1; border-radius: 10px; padding: 20px; margin-bottom: 24px; }
.account-summary dl { margin: 0; }
.account-summary dl > div { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 9px 0; }
.account-summary dd { margin: 0; color: #25374b; font-variant-numeric: tabular-nums; white-space: nowrap; }
.account-summary .summary-balance { border-top: 1px solid #ccd7e5; margin-top: 8px; padding-top: 16px; font-size: 18px; font-weight: bold; }
.account-summary p { font-size: 12px; color: #657589; margin: 12px 0 0; }
.holder-payments { background: #f4f7fb; border: 1px solid #e1e8f1; border-radius: 8px; padding: 20px; overflow: hidden; }
.holder-payments ::v-deep .v-data-table { background-color: #f4f7fb; }
.changes-heading { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.changes-heading h2 { margin-bottom: 12px; }
.payment-total { flex: 0 0 auto; margin: 0 16px; font-variant-numeric: tabular-nums; }
.payment-table th { text-align: right !important; }
.payment-table td:first-child, .payment-table td:last-child { white-space: nowrap; }
.reversal-label, .reversal-amount { color: #b34734; }
.empty-payments { color: #657589; margin: 8px 0; }
.holder-actions { padding: 16px 24px; border-top: 1px solid #e4e8ee; background: white; }
@media (max-width: 600px) { .holder-body { padding: 16px !important; } .holder-title { font-size: 18px; } .account-summary { padding: 16px; } .payment-total { margin: 0 8px; } }
</style>
