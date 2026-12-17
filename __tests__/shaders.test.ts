import { spawnSync } from 'child_process';
import path from 'path';

/**
 * الشيدر لازم يترجم قبل ما نعتبر البيلد سليم.
 * الفحص نفسه في scripts/check-shaders.cjs لأنه محتاج node + wasm، مش jest.
 */
describe('شيدر الزجاج', () => {
  it('بيترجم على SkSL من غير أخطاء', () => {
    const script = path.join(__dirname, '..', 'scripts', 'check-shaders.cjs');
    const run = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 120000 });
    const output = `${run.stdout ?? ''}${run.stderr ?? ''}`;
    expect(output).toContain('ok   LIQUID_SRC');
    expect(output).toContain('ok   RIM_SRC');
    expect(run.status).toBe(0);
  }, 120000);
});
