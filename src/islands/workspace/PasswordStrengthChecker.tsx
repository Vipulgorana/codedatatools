import { engine, type StrengthData } from '../../engines/password-strength';
import { FormConvertWorkspace, type FormConvertConfig } from './FormConvertWorkspace';

export function PasswordStrengthChecker({ name }: { name: string; sample: string; slug: string }) {
  const config: FormConvertConfig = {
    toolName: name,
    processLabel: 'Check',
    processIcon: 'password',
    resultHeading: 'Estimate',
    downloadName: 'strength.json',
    fields: [{ type: 'text', id: 'password', label: 'Password', default: '', secret: true }],
    convert: (values) => {
      const result = engine(String(values['password']), undefined, { progress: () => undefined });
      if (!result.ok)
        return {
          ok: false,
          message: result.diagnostics[0]?.message ?? 'Check the values.',
          quiet: values['password'] === '',
        };
      const data = result.data as StrengthData;
      return {
        ok: true,
        rows: data.rows,
        ...(data.problems.length ? { listTitle: 'What weakens it', listItems: data.problems } : {}),
        jsonPayload: Object.fromEntries(data.rows.map((row) => [row.id, row.value])),
      };
    },
  };
  return <FormConvertWorkspace config={config} />;
}
