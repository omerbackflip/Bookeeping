<template>
  <div class="table-page">
    <v-alert v-if="refreshWarning" type="warning" text dismissible @input="refreshWarning = ''">{{ refreshWarning }}</v-alert>
    <TableManager
      :rows="tables"
      :catalog-id="TABLE_IDS.CATALOG"
      :loading="loading"
      :saving="saving"
      :error="error"
      @refresh="loadTables"
      @create="createRow"
      @update="updateRow"
      @delete="deleteRow"
      @clear-error="error = ''"
    >
      <template v-slot:toolbar-actions="{ rows, table }">
        <export-excel :data="$formatDataForExport(rows)" type="xlsx" :name="'table-' + table.table_code" :title="table.description">
          <v-btn class="table-export" text small :disabled="loading || saving || !rows.length">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" /></svg>
            ייצוא
          </v-btn>
        </export-excel>
      </template>
    </TableManager>
  </div>
</template>

<script>
import { TableManager } from './shared/Tables';
import { TABLE_IDS, TABLE_MODEL } from '../constants/constants';
import apiService from '../services/apiService';

export default {
  name: 'table-list',
  components: { TableManager },
  data() {
    return { TABLE_IDS, tables: [], loading: false, saving: false, error: '', refreshWarning: '' };
  },
  mounted() { this.loadTables(); },
  methods: {
    async fetchRows() {
      const response = await apiService.clientGetEntities(TABLE_MODEL);
      if (!Array.isArray(response.data)) throw new Error('Invalid table response');
      return response.data;
    },
    async loadTables() {
      if (this.loading || this.saving) return;
      this.loading = true;
      this.error = '';
      this.refreshWarning = '';
      try { this.tables = await this.fetchRows(); }
      catch (_) { this.error = 'לא ניתן לטעון את הטבלאות. נסו לרענן שוב.'; }
      finally { this.loading = false; }
    },
    createRow(data) { return this.persist('create', data); },
    updateRow(change) { return this.persist('update', change); },
    deleteRow(row) { return this.persist('delete', row); },
    async persist(action, payload) {
      if (this.saving || this.loading) return;
      this.saving = true;
      this.error = '';
      this.refreshWarning = '';
      // Ensure the shared GUI observes saving before even an immediate response.
      await this.$nextTick();
      try {
        if (action === 'create') {
          const response = await apiService.create(payload, { model: TABLE_MODEL });
          if (response.data && response.data._id) this.tables = [...this.tables, response.data];
        } else if (action === 'update') {
          const response = await apiService.updateEntity({ _id: payload.id }, payload.data, { model: TABLE_MODEL });
          this.tables = this.tables.map(row => row._id === payload.id ? { ...row, ...payload.data, ...response.data } : row);
        } else {
          await apiService.deleteOne({ model: TABLE_MODEL, id: payload._id });
          this.tables = this.tables.filter(row => row._id !== payload._id);
        }
        // A successful write must not become a retryable save if refresh fails.
        try { this.tables = await this.fetchRows(); }
        catch (_) { this.refreshWarning = 'השינוי נשמר, אך רענון הרשימה נכשל. לחצו על רענון.'; }
      } catch (_) {
        this.error = action === 'delete' ? 'לא ניתן למחוק את הפריט. נסו שוב.' : 'לא ניתן לשמור את הרשומה. הנתונים נשארו בטופס לניסיון חוזר.';
      } finally { this.saving = false; }
    }
  }
};
</script>

<style scoped>
.table-page { background: #f6f8fa; padding: 34px 28px; min-height: calc(100vh - 64px); }
.table-export { color: #7c9199; font-size: 12px; text-transform: none; letter-spacing: 0; }
.table-export svg { width: 16px; height: 16px; margin-inline-end: 6px; }
@media (max-width: 720px) { .table-page { padding: 24px 14px; } }
</style>
