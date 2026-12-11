import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { apiErrorMessage, fieldErrors } from '../../../core/api-error';
import { StatusFilter, statusParams } from '../../../shared/components/status-filter/status-filter.component';
import { ApiResource, Params } from '../../../shared/services/api-resource';
import { withFeedback } from '../../../shared/states/with-feedback';
import { AuthStore } from '../../auth/states/auth.store';
import { EMPTY_EMPLOYEE_FORM, employeeColumns } from '../configs/employees.configs';
import { printEmployeeBadge } from '../employee-badge';
import { exportEmployees } from '../employees-exports';
import { Employee, EmployeeFormState, EmployeeFormValue, EmployeePermissions, EmployeesState, ExportFormat, Option } from '../models/employee.models';

const INITIAL: EmployeesState = {
  status: 'active', department: null, designation: null, departments: [], designations: [],
  exporting: null, printing: null, form: EMPTY_EMPLOYEE_FORM,
};

/** Estado da tela de funcionários: filtros, opções, formulário, foto, crachá e exportação. */
export const EmployeesStore = signalStore(
  withState<EmployeesState>(INITIAL),
  withFeedback(),
  withComputed((state, auth = inject(AuthStore)) => {
    const permissions = computed<EmployeePermissions>(() => ({
      create: auth.can()('employees', 'create'),
      update: auth.can()('employees', 'update'),
      delete: auth.can()('employees', 'delete'),
    }));
    /** Edição na célula só para quem pode alterar e fora da lista de excluídos. */
    const editable = computed(() => permissions().update && state.status() !== 'deleted');
    return {
      permissions,
      editable,
      columns: computed(() => employeeColumns(editable(), state.departments(), state.designations())),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => {
    const patchForm = (form: Partial<EmployeeFormState>) => patchState(store, state => ({ form: { ...state.form, ...form } }));
    const params = (): Params => ({
      ...statusParams(store.status()),
      ...(store.department() ? { department_id: store.department()! } : {}),
      ...(store.designation() ? { designation_id: store.designation()! } : {}),
    });

    return {
      /** Filtros atuais, relidos pela tabela a cada carga. */
      params,

      setStatus: (status: StatusFilter): void => patchState(store, { status }),
      setDepartment: (department: number | null): void => patchState(store, { department }),
      setDesignation: (designation: number | null): void => patchState(store, { designation }),

      async loadOptions(): Promise<void> {
        try {
          const [departments, designations] = await Promise.all([api.all<Option>('departments', { active: 1 }), api.all<Option>('designations', { active: 1 })]);
          patchState(store, { departments, designations });
        } catch (error: unknown) {
          store.fail(error, 'Não foi possível carregar departamentos e profissões.');
        }
      },

      openForm(record: Employee | null): void {
        patchState(store, { form: { ...EMPTY_EMPLOYEE_FORM, photo: record?.photo_url ?? null } });
      },

      /** Cria ou atualiza; devolve `false` quando a API recusa (os erros ficam em `form`). */
      async save(record: Employee | null, value: EmployeeFormValue): Promise<boolean> {
        const body = { name: value.name.trim(), department_id: value.departmentId, designation_id: value.designationId, activated: value.activated };
        patchForm({ saving: true, error: null, errors: {} });
        try {
          await (record ? api.update<Employee>('employees', record.id, body) : api.create<Employee>('employees', body));
          patchForm({ saving: false });
          store.changed(record ? 'Funcionário atualizado.' : 'Funcionário criado.');
          return true;
        } catch (error: unknown) {
          patchForm({ saving: false, errors: fieldErrors(error), error: apiErrorMessage(error) });
          return false;
        }
      },

      async uploadPhoto(record: Employee, file: File): Promise<void> {
        patchForm({ uploading: true, error: null });
        try {
          const result = await api.upload<{ photo_url?: string | null }>(`employees/${record.id}/photo`, 'photo', file);
          patchForm({ uploading: false, photo: result.photo_url ?? URL.createObjectURL(file) });
          store.changed('Funcionário atualizado.');
        } catch (error: unknown) {
          patchForm({ uploading: false, error: apiErrorMessage(error, 'Não foi possível enviar a foto.') });
        }
      },

      remove: (employee: Employee) => store.run(() => api.remove('employees', employee.id), 'Funcionário excluído.'),

      restore: (employee: Employee) => store.run(() => api.restore('employees', employee.id), 'Funcionário restaurado.'),

      async badge(employee: Employee): Promise<void> {
        patchState(store, { printing: employee.id, error: null });
        try {
          await printEmployeeBadge(employee);
        } catch (error: unknown) {
          store.fail(error, 'Não foi possível gerar o crachá.');
        } finally {
          patchState(store, { printing: null });
        }
      },

      /** Excel/PDF com todos os registros do filtro atual (o `showExport` do legado). */
      async export(format: ExportFormat): Promise<void> {
        patchState(store, { exporting: format, error: null });
        try {
          exportEmployees(format, await api.all<Employee>('employees', params()));
        } catch (error: unknown) {
          store.fail(error);
        } finally {
          patchState(store, { exporting: null });
        }
      },
    };
  }),
);
