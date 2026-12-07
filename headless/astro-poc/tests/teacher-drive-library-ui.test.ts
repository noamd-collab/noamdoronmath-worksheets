import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { parseHTML } from 'linkedom';

const source = readFileSync(new URL('../public/teachers/personal-drive-ui.js', import.meta.url), 'utf8');
const folder = 'https://drive.google.com/drive/folders/teacher-folder';
const done = () => new Promise<void>(resolve => setImmediate(resolve));
type FileToSave = { name: string; blob: Blob };
type Mounted = {
  destroy(): void;
  wantsAutoSave(): boolean;
  saveIfChosen(files: FileToSave[], key: string): Promise<string | null>;
};
type Library = { mount(target: Element, settings: object): Mounted };

function fixture(offerAutoSave = false) {
  const { document, window } = parseHTML('<html><head></head><body><section></section></body></html>');
  const actions: string[] = [];
  const files = [{ name: 'sheet.pdf', blob: new Blob(['worksheet']) }];
  let connected = false;
  const model = {
    key: 'selection-1',
    async getFiles() { return files; },
  };
  const global = Object.assign(new EventTarget(), {
    NoamTeacherDrive: {
      isConnected: () => connected,
      async getFolderLink() { actions.push('read link'); return folder; },
      async prepare() { actions.push('prepare'); },
      async connect() { connected = true; actions.push('connect'); return folder; },
      async saveFiles(data: FileToSave[], key: string) {
        assert.equal(data[0].blob, files[0].blob);
        actions.push('save ' + key);
        return folder;
      },
    },
    NoamDriveLibrary: undefined as Library | undefined,
  });
  runInNewContext(source, { window: global, document });
  const handle = global.NoamDriveLibrary!.mount(document.querySelector('section')!, {
    getKey: () => model.key, getFiles: () => model.getFiles(), offerAutoSave,
  });
  const panel = document.querySelector('details')!;
  const [connect, save, decline] = [...panel.querySelectorAll('button')];
  const link = panel.querySelector('a')!;
  const auto = panel.querySelector('input')!;
  const toggle = async (open: boolean) => {
    panel.open = open;
    panel.dispatchEvent(new window.Event('toggle'));
    await done();
  };
  return { handle, global, model, actions, files, panel, connect, save, decline, link, auto, toggle };
}

test('opening and declining the optional library neither grants access nor uploads a file', async () => {
  const ui = fixture();
  assert.deepEqual(ui.actions, []);
  await ui.toggle(true);
  assert.equal(ui.link.getAttribute('href'), folder);
  ui.decline.click();
  assert.equal(ui.panel.open, false);
  assert.equal(ui.link.getAttribute('href'), null);
  assert.deepEqual(ui.actions, ['read link', 'prepare']);
});

test('explicit file save uses the current selection and drops an outdated prepared file', async () => {
  const ui = fixture();
  await ui.toggle(true);
  ui.connect.click(); await done();
  ui.save.click(); await done();
  assert.equal(ui.actions.at(-1), 'save selection-1');
  assert.match(ui.panel.querySelector('[role=status]')!.textContent!, /sheet\.pdf/);
  ui.model.getFiles = async () => { ui.model.key = 'selection-2'; return ui.files; };
  ui.save.click(); await done();
  assert.equal(ui.actions.filter(action => action.startsWith('save ')).length, 1);
  assert.match(ui.panel.querySelector('[role=status]')!.textContent!, /השתנו/);
});

test('auto-save requires a separate explicit selection and clears it after success, collapse and account change', async () => {
  const ui = fixture(true);
  await ui.toggle(true);
  ui.connect.click(); await done();
  assert.equal(await ui.handle.saveIfChosen(ui.files, 'ai-1'), null);
  ui.auto.checked = true;
  assert.equal(await ui.handle.saveIfChosen(ui.files, 'ai-1'), folder);
  assert.equal(ui.handle.wantsAutoSave(), false);
  ui.auto.checked = true;
  await ui.toggle(false); await ui.toggle(true);
  assert.equal(ui.handle.wantsAutoSave(), false);
  ui.auto.checked = true;
  ui.global.dispatchEvent(new Event('noam:drive-disconnected'));
  assert.equal(ui.link.getAttribute('href'), null);
  assert.equal(ui.handle.wantsAutoSave(), false);
  ui.handle.destroy();
  assert.equal(ui.panel.isConnected, false);
});
