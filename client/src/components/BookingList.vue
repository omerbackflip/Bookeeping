<template>
  <div class="list row">
    <v-layout>
      <v-flex>
        <v-data-table
			:headers="headers"
			:items="filteredList"
			:search="search"
			disable-pagination
			hide-default-footer
			fixed-header
			height="80vh"
			class="elevation-3 mt-0"
			no-data-text="No data available for current selected year!"
			:loading="isLoading"
			loading-text="Loading... Please wait"
			loader-height="20"
			mobile-breakpoint="0"
			@input="selectRow()"
			:show-select="showSelect"
			single-select
			item-key="_id"
			v-model="selected"
			dense>
			<template v-slot:top>
				<v-toolbar flat>
					<v-toolbar-title> {{header}} - {{filteredList.length.toLocaleString()}} </v-toolbar-title>
					<v-spacer></v-spacer>
					<v-text-field v-model="search" label="Search" class="mx-4 sreach-width" clearable></v-text-field>
					<v-spacer></v-spacer>
					<v-btn x-small class="mr-2" :loading="bankSummaryLoading" @click="openBankSummary()">Bank summary</v-btn>
					<v-btn x-small @click="removeAllBooks()">delete</v-btn>
				</v-toolbar>
			</template>
			<template v-slot:[`item.actions`]="{ item }">
				<v-icon small @click="editOne(item.id)">mdi-pencil</v-icon>
				<v-icon small @click="deleteOne(item.id)">mdi-delete</v-icon>
			</template>
			<template v-slot:[`item.asmchta_date`]="{ item }">
				<span> {{ item.asmchta_date | formatDate }}</span>
			</template>
			<template v-slot:[`item.record_schum`]="{ item }">
				<span>{{ item.record_schum ? item.record_schum.toLocaleString() : "" }}</span>
			</template>
			<template v-slot:[`item.schum_hova`]="{ item }">
				<span>{{ item.schum_hova ? item.schum_hova.toLocaleString() : "" }}</span>
			</template>
			<template v-slot:[`item.schum_zchut`]="{ item }">
				<span>{{ item.schum_zchut ? item.schum_zchut.toLocaleString() : "" }}</span>
			</template>
			<template v-slot:[`item.cust_lname`]="{ item }">
				<span @click="getSummary('cust', item.cust_lname)" class="summary">{{ item.cust_lname }}</span>
			</template>
		</v-data-table>
      </v-flex>
      <v-dialog v-model="bankSummaryDialog" max-width="1200px">
        <v-card>
          <v-card-title class="bank-summary-title">
            <span class="bank-summary-heading">Bank summary — {{ bankSummaryCompany }} — All years</span>
            <template v-if="!bankSummaryError">
              <v-select v-model="selectedBankAccount" :items="bankAccountOptions" label="Bank account"
                item-text="label" item-value="value" outlined dense hide-details
                class="bank-account-select" @change="refreshBankSummary" />
              <v-btn v-if="selectedBankSummary" small @click="selectedBankSummary = null">All banks</v-btn>
              <export-excel :data="$formatDataForExport(bankExportRows)" type="xlsx" :name="bankExportName" :title="bankExportName">
                <v-btn small>Export Excel <v-icon small>mdi-download</v-icon></v-btn>
              </export-excel>
            </template>
            <v-spacer />
            <v-btn text @click="bankSummaryDialog = false">Close</v-btn>
          </v-card-title>
          <v-card-text>
            <v-alert v-if="bankSummaryError" type="error">{{ bankSummaryError }}</v-alert>
            <v-progress-linear v-if="bankSummaryLoading" indeterminate />
            <template v-else-if="!bankSummaryError">
              <div v-if="selectedBankSummary" class="mb-3">{{ selectedBankSummary.bank }} — {{ selectedBankSummary.code }}</div>
              <v-alert v-if="bankAmbiguousCount" type="warning" text>{{ bankAmbiguousCount }} bank records match multiple categories and were excluded from totals.</v-alert>
              <!-- <div class="mb-3">
                Records: {{ bankVisibleTotals.count.toLocaleString() }} |
                record_schum: {{ formatBankAmount(bankVisibleTotals.record_schum) }} |
                schum_hova: {{ formatBankAmount(bankVisibleTotals.schum_hova) }} |
                schum_zchut: {{ formatBankAmount(bankVisibleTotals.schum_zchut) }} |
                Net (hova − zchut): {{ formatBankAmount(bankVisibleTotals.net) }}
              </div> -->
              <v-data-table :headers="selectedBankSummary ? bankDetailHeaders : bankSummaryHeaders"
                :items="selectedBankSummary ? selectedBankSummary.records : bankSummaryRows"
                :item-key="selectedBankSummary ? '_id' : 'id'"
                disable-pagination hide-default-footer fixed-header height="60vh" dense
                no-data-text="No bank records available">
                <template v-slot:[`item.bank`]="{ item }">
                  <a href="#" @click.prevent="selectedBankSummary = item">{{ item.bank }}</a>
                </template>
                <template v-slot:[`item.asmchta_date`]="{ item }">{{ item.asmchta_date | formatDate }}</template>
                <template v-slot:[`item.record_schum`]="{ item }">{{ formatBankAmount(item.record_schum) }}</template>
                <template v-slot:[`item.schum_hova`]="{ item }">{{ formatBankAmount(item.schum_hova) }}</template>
                <template v-slot:[`item.schum_zchut`]="{ item }">{{ formatBankAmount(item.schum_zchut) }}</template>
                <template v-slot:[`item.net`]="{ item }">{{ formatBankAmount(item.net) }}</template>
              </v-data-table>
            </template>
          </v-card-text>
        </v-card>
      </v-dialog>
      <!-- SummaryDialog for cust_name -->
      <v-dialog v-model="summaryDialog" max-width="600px">
        <v-card>
            <v-flex>
                <v-data-table
					:headers="summaryHeaders"
					:items="summaryFilter"
					disable-pagination
					hide-default-footer
					mobile-breakpoint="350"
					fixed-header
					class="elevation-3"
					height="80vh"
					dense>
					<template v-slot:top>
						<v-toolbar>
						<v-spacer />
							<export-excel
								:data="$formatDataForExport(summaryFilter)"
								type="xlsx"
								:name="summaryName"
								:title="summaryName"
								:footer="summaryTotal.toLocaleString()"
								class="mt-3">
								<v-toolbar-title>
									{{ summaryName }} - {{summaryTotal.toLocaleString() }}
									<v-btn small class="btn btn-danger">
										<v-icon>mdi-download</v-icon>
									</v-btn>
								</v-toolbar-title>
							</export-excel>
						<v-spacer />
						</v-toolbar>
					</template>				  				
					<template v-slot:[`item.record_schum`]="{ item }">
						<span>{{ item.record_schum ? item.record_schum.toLocaleString() : "" }}</span>
					</template>
					<template v-slot:[`item.asmchta_date`]="{ item }">
						<span> {{ item.asmchta_date | formatDate }}</span>
					</template>
                </v-data-table>
            </v-flex>
        </v-card>
      </v-dialog>
    </v-layout>
  </div>
</template>



<script>
import Vue from "vue";
import moment from "moment";
// import VueVirtualTable from 'vue-virtual-table'
import apiService from '../services/apiService';
import { BOOKS_MODEL, TABLE_MODEL, loadTable, TABLE_IDS } from '../constants/constants';
Vue.filter("formatDate", function (value) {
	if (value) {
		//return moment(String(value)).format('MM/DD/YYYY hh:mm')
		return moment(String(value)).format("DD/MM/YYYY");
	}
});

export default {
	name: "booking-list",
	props: ['showSelect'],
	// components: { VueVirtualTable },
	data() {
		return {
            loadTable,
			bookList: [],
			filteredList: [],
			currInvoice: null,
			currentIndex: -1,
			search: "",
			headers: [
				{ text: "company", 		value: "company", class: "red white--text"	},
				{ text: "Asmchta date", value: "asmchta_date", class: "red white--text"	},
				{ text: "record_id", 	value: "record_id", class: "red white--text"},
				{ text: "year", 		value: "year", 		class: "red white--text"},
				{ text: "record_schum", value: "record_schum", class: "red white--text"},
				{ text: "pratim", 		value: "pratim", 	class: "red white--text"},
				{ text: "asmacta1", 	value: "asmacta1", 	class: "red white--text"},
				{ text: "schum_hova", 	value: "schum_hova", 	class: "red white--text"},
				{ text: "schum_zchut", 	value: "schum_zchut", 	class: "red white--text"},
				{ text: "cust_lname", 	value: "cust_lname", 	class: "red white--text"},
				{ text: "cust_id", 		value: "cust_id",class: "red white--text"},
				{ text: "sort_code", 	value: "sort_code",class: "red white--text"},
				{ text: "bs_item_name", value: "bs_item_name",class: "red white--text"},
				{ text: "bs_item_id", 	value: "bs_item_id",class: "red white--text"},
				{ text: "bs_group_name",value: "bs_group_name",class: "red white--text"},
				{ text: "bs_group_id",	value: "bs_group_id",class: "red white--text"},
			],
			// headers: [
			// 	{ name: "company", 		prop: "company", 		actionName: 'company', 	searchable: true },
			// 	{ name: "Asmchta date", prop: "_action", 		actionName: 'asmchta_date'},
			// 	{ name: "record_id", 	prop: "record_id", 								numberFilter: true},
			// 	{ name: "year", 		prop: "year", 									searchable: true},
			// 	{ name: "record_schum", prop: "record_schum", 		actionName: 'record_schum', numberFilter: true},
			// 	{ name: "pratim", 		prop: "pratim", 								searchable: true },
			// 	{ name: "asmacta1", 	prop: "asmacta1", 								searchable: true },
			// 	{ name: "schum_hova", 	prop: "_action", 		actionName: 'schum_hova', },
			// 	{ name: "schum_zchut", 	prop: "_action", 		actionName: 'schum_zchut', },
			// 	{ name: "cust_lname", 	prop: "_action", 		actionName: 'cust_lname', },
			// 	{ name: "cust_fname", 	prop: "cust_fname", 							searchable: true },
			// 	{ name: "bs_item_name", prop: "bs_item_name", 							searchable: true },
			// 	{ name: "bs_group_name",prop: "bs_group_name",							searchable: true,},
			// 	{ name: "Action", 		prop: "_action", 		actionName: "actionCommon" },
			// ],
			book: {
				id: null,
				asmchta_date: "",
				record_id: null,
				record_schum: null,
				pratim: "",
				asmacta1: null,
				schum_hova: null,
				schum_zchut: null,
				cust_lname: "",
				cust_id: null,
				sort_code: null,
				bs_item_name: "",
				bs_item_id: null,
				bs_group_name: "",
				bs_group_id: null,
			},
			isLoading: true,
			selectedYear: ['2026'],
			selectedCompany: 'ביצועים',
			searchedBooks: [],
			summaryDialog: false,
			summaryTotal: 0,
			summaryFilter: [],
			summaryName: "",
			summaryHeaders: [
				{ text: "Schum", value: "record_schum", align: "right" },
				{ text: "Pratim", value: "pratim", align: "right" },
				{ text: "Asmacta1", value: "asmacta1", align: "right" },
				{ text: "Date", value: "asmchta_date", align: "right"},
			],
			selected: [],
			header: '',
			cardsList: [],
			summaryHint: '',
			bankSummaryDialog: false,
			bankSummaryLoading: false,
			bankSummaryError: '',
			bankSummaryCompany: '',
			bankSummaryRows: [],
			bankAccounts: [],
			bankCategories: [],
			bankBooks: [],
			selectedBankAccount: null,
			bankAmbiguousCount: 0,
			selectedBankSummary: null,
			bankSummaryHeaders: [
				{ text: 'Bank', value: 'bank' },
				{ text: 'Code', value: 'code' },
				{ text: 'Records', value: 'count' },
				{ text: 'record_schum', value: 'record_schum' },
				{ text: 'schum_hova', value: 'schum_hova' },
				{ text: 'schum_zchut', value: 'schum_zchut' },
				{ text: 'Net (hova − zchut)', value: 'net' },
			],
			bankDetailHeaders: [
				{ text: 'Date', value: 'asmchta_date' },
				{ text: 'Year', value: 'year' },
				{ text: 'record_id', value: 'record_id' },
				{ text: 'pratim', value: 'pratim' },
				{ text: 'asmacta1', value: 'asmacta1' },
				{ text: 'cust_lname', value: 'cust_lname' },
				{ text: 'cust_id', value: 'cust_id' },
				{ text: 'Bank account', value: 'bankAccountName' },
				{ text: 'Matched by', value: 'bankMatch' },
				{ text: 'record_schum', value: 'record_schum' },
				{ text: 'schum_hova', value: 'schum_hova' },
				{ text: 'schum_zchut', value: 'schum_zchut' },
				{ text: 'Net (hova − zchut)', value: 'net' },
			],
		};
	},

	computed: {
		bankAccountOptions() {
			return [{ label: 'All bank accounts', value: null }, ...this.bankAccounts.map(account => ({
				label: `${account.description} (${account.numeric})`, value: Number(account.numeric),
			}))];
		},
		bankVisibleTotals() {
			if (this.selectedBankSummary) return this.selectedBankSummary;
			return this.bankTotals(this.bankSummaryRows);
		},
		bankExportRows() {
			if (this.selectedBankSummary) return this.selectedBankSummary.records;
			return this.bankSummaryRows.map(({ bank, code, count, record_schum, schum_hova, schum_zchut, net }) =>
				({ bank, code, count, record_schum, schum_hova, schum_zchut, net }));
		},
		bankExportName() {
			const account = this.bankAccountOptions.find(option => option.value === this.selectedBankAccount);
			return `Bank summary - ${this.bankSummaryCompany} - ${account ? account.label : 'All bank accounts'} - ${this.selectedBankSummary ? this.selectedBankSummary.bank : 'All categories'} - All years`
				.replace(/[\\/:*?"<>|]/g, '-');
		},
	},
	methods: {
		refreshBankSummary() {
			this.selectedBankSummary = null;
			this.bankSummaryRows = this.buildBankSummary(this.bankCategories, this.bankBooks);
		},
		bankWords(value) {
			return String(value || '').normalize('NFKC').toLowerCase()
				.replace(/["'\u05f3\u05f4]/g, '')
				.replace(/[^a-z0-9\u05d0-\u05ea]+/g, ' ').trim().split(/\s+/).filter(Boolean);
		},
		buildBankSummary(banks, books) {
			const accounts = new Map(this.bankAccounts
				.filter(account => account.textValue === this.bankSummaryCompany)
				.map(account => [String(account.numeric), account]));
			// Common accounting words alone do not identify a payment category.
			const commonWords = new Set(['החזר', 'החזרי', 'החזרים', 'זיכוי', 'זכות', 'חיוב', 'חובה', 'תשלום', 'תשלומים', 'העברה', 'בנק', 'מס']);
			const descriptions = banks.map(bank => this.bankWords(bank.description));
			const keywords = descriptions.map(words => [...new Set(words.filter(word => word.length >= 3 && !commonWords.has(word)))]);
			const uniqueKeywords = keywords.map(words => words.filter(word => keywords.filter(other => other.includes(word)).length === 1));
			const rows = banks.map(bank => ({
				id: bank._id, bank: bank.description || 'Unnamed bank',
				code: bank.numeric === null || bank.numeric === undefined ? '' : String(bank.numeric), records: [],
			}));
			this.bankAmbiguousCount = 0;
			books.forEach(record => {
				const account = accounts.get(String(record.cust_id));
				if (record.company !== this.bankSummaryCompany || !account ||
					(this.selectedBankAccount !== null && Number(record.cust_id) !== this.selectedBankAccount)) return;
				const reference = record.asmacta1 === null || record.asmacta1 === undefined ? '' : String(record.asmacta1);
				let matches = rows.map((row, index) => row.code !== '' && row.code === reference ? index : -1).filter(index => index !== -1);
				let bankMatch = 'Exact code';
				if (!matches.length) {
					const words = this.bankWords(record.pratim);
					matches = uniqueKeywords.map((terms, index) => terms.some(term => words.some(word =>
						word === term || (term.length >= 4 && /^[ובכלמשה]/.test(word) && word.slice(1) === term)
					)) ? index : -1).filter(index => index !== -1);
					bankMatch = 'Description wording';
				}
				if (matches.length > 1) this.bankAmbiguousCount += 1;
				if (matches.length !== 1) return;
				rows[matches[0]].records.push({ ...record, bankAccountName: account.description, bankMatch, net: this.bankAmount(record.schum_hova) - this.bankAmount(record.schum_zchut) });
			});
			return rows.map(row => {
				row.records.sort((a, b) => new Date(b.asmchta_date) - new Date(a.asmchta_date));
				return { ...row, ...this.bankTotals(row.records) };
			});
		},
		bankAmount(value) {
			const amount = Number(value);
			return Number.isFinite(amount) ? amount : 0;
		},
		formatBankAmount(value) {
			return this.bankAmount(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
		},
		bankTotals(rows) {
			return rows.reduce((total, row) => {
				total.count += row.count === undefined ? 1 : row.count;
				total.record_schum += this.bankAmount(row.record_schum);
				total.schum_hova += this.bankAmount(row.schum_hova);
				total.schum_zchut += this.bankAmount(row.schum_zchut);
				total.net = total.schum_hova - total.schum_zchut;
				return total;
			}, { count: 0, record_schum: 0, schum_hova: 0, schum_zchut: 0, net: 0 });
		},
		async openBankSummary() {
			this.bankSummaryCompany = this.selectedCompany;
			this.bankSummaryDialog = true;
			this.bankSummaryLoading = true;
			this.bankSummaryError = '';
			this.bankSummaryRows = [];
			this.bankAccounts = [];
			this.bankCategories = [];
			this.bankBooks = [];
			this.selectedBankAccount = null;
			this.bankAmbiguousCount = 0;
			this.selectedBankSummary = null;
			try {
				const [banksResponse, accountsResponse] = await Promise.all([
					apiService.clientGetEntities(TABLE_MODEL, { table_id: TABLE_IDS.BANK_CARDS, _sort: JSON.stringify({ table_code: 1 }) }),
					apiService.clientGetEntities(TABLE_MODEL, { table_id: TABLE_IDS.BANK_ACCOUNTS, textValue: this.bankSummaryCompany, _sort: JSON.stringify({ table_code: 1 }) }),
				]);
				this.bankAccounts = accountsResponse.data.filter(account => account.textValue === this.bankSummaryCompany &&
					account.numeric !== null && account.numeric !== undefined && Number.isInteger(Number(account.numeric)) && Number(account.numeric) > 0);
				if (!this.bankAccounts.length) {
					this.bankSummaryError = 'No bank accounts configured for this company. Configure them in Table List (table 9).';
					return;
				}
				const booksResponse = await apiService.clientGetEntities(BOOKS_MODEL, {
					filter: JSON.stringify({ company: this.bankSummaryCompany, cust_id: { $in: this.bankAccounts.map(account => Number(account.numeric)) } }),
					_sort: JSON.stringify({ asmchta_date: -1 }),
				});
				this.bankCategories = banksResponse.data;
				this.bankBooks = booksResponse.data;
				this.refreshBankSummary();
			} catch (error) {
				this.bankSummaryError = 'Unable to load bank summary. Close this dialog and try again.';
			} finally {
				this.bankSummaryLoading = false;
			}
		},
		rowClicked(row) {
			this.currInvoice = row;
		},

		async deleteOne(id) {
			if (window.confirm("Are you sure you want to delete one item ?")) {
				const response = await apiService.deleteOne({ model: BOOKS_MODEL, id });
				if (response) {
					this.refreshList();
				}
			}
		},

		async retrieveBooks() {
			this.selectedYear = this.$route.query.year || this.selectedYear;
			this.isLoading = true;
			const response = await apiService.clientGetEntities(BOOKS_MODEL,{year: this.selectedYear, company: this.selectedCompany});
			if (response && response.data) {
				this.bookList = response.data;
				this.filteredList = this.bookList.sort((a,b) => {return a.cust_id - b.cust_id});
			}
			this.header = this.selectedYear + ' ' + this.selectedCompany
			this.isLoading = false;
		},

		refreshList() {
			this.retrieveBooks();
			this.currInvoice = null;
			this.currentIndex = -1;
		},

		removeAllBooks() {
			if (window.confirm(`Are you sure you want to delete all BOOKING of ${this.selectedYear} ?`)) {
				apiService.deleteAll({ model: BOOKS_MODEL, year: this.selectedYear })
				.then(() => {
					this.refreshList();
				})
				.catch((e) => {
					console.log(e);
				});
			}
		},

		editOne(id) {
			this.$router.push({ name: "invoice-details", params: { id: id } });
		},

		async getSummary(summaryField, summaryItem) {
			this.isLoading = true;
			let response = "";
			switch (summaryField) {
				case 'cust':
					// fatch all paymanets for this project cross years.
					response = await apiService.clientGetEntities(BOOKS_MODEL, {cust_lname: summaryItem , company: this.selectedCompany})
					this.summaryFilter = response.data
					this.summaryFilter.sort((a, b) => new Date(b.asmchta_date) - new Date(a.asmchta_date)); // sort the summary by date
					break;
				default : break;
			}
			this.summaryName = summaryItem.replaceAll(".","-");
			this.summaryTotal = this.summaryFilter.reduce((currentTotal, item) =>{
				return item.record_schum + currentTotal
			}, 0)
			if (!this.summaryDialog) {
				this.summaryDialog = true;
			}
			this.isLoading = false;
		},

		selectRow() {
			// this.selected[0] ? this.$emit('findMatch', this.selected[0]) : ''
			this.$emit('findMatch', this.selected[0] || '') 
		},

	},

	async mounted() {
		this.retrieveBooks();
		this.cardsList = (await loadTable(TABLE_IDS.CARDS)).map((code) => code.description)
		this.$root.$on("yearChange", (year) => {
			this.summaryHint = '',
			this.selectedYear = year;
		});

		this.$root.$on("companyChange", (company) => {
			this.summaryHint = '',
			this.selectedCompany = company;
		});
	},

	watch: {
		selectedYear() {
			this.retrieveBooks();
		},
		selectedCompany() {
			this.bankSummaryDialog = false;
			this.retrieveBooks();
		},
	},
};
</script>

<style>
.list {
  text-align: right;
  max-width: auto;
  margin: auto;
}

.table-margin{
	margin-top: 20px !important;
}

.summary {
  cursor: pointer;
  text-decoration: underline;
  color: blue;
}
.mt-2{
	margin-top: 20px;
}
.fab-button-placement{
	bottom: 70px !important;
    right: 45px !important;
}
/* .header-line{
    background: blue !important;
	color: grey !important;
} */
.hdr-styles{
	background: blue !important;
	color: white !important;
}
.sreach-width {
  width: 4rem;
}
.v-list-item__title{
	text-align: -webkit-right;
}

.bank-summary-title {
  flex-wrap: nowrap;
  gap: 12px;
  overflow-x: auto;
}

.bank-summary-heading {
  white-space: nowrap;
  margin-right: 4px;
}

.bank-summary-title .bank-account-select {
  width: 220px;
  max-width: 220px;
  flex: 0 0 220px;
  margin: 0;
  padding-top: 0;
}

.bank-summary-title .v-btn,
.bank-summary-title .export-excel {
  flex: 0 0 auto;
}
</style>
