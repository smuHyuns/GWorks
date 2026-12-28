'use strict';

// This runs inside the real renderer launched by smoke.cjs, using only its temporary profile.
module.exports = async function checkViews() {
  const check = (value, name) => {
    if (!value) throw new Error(name);
  };
  const project = put(mkProject({ name: '테스트 지도' }));
  const work = get('test1');
  work.pid = project.id;
  work.end = TODAY;
  work.subs = [{ id: 's1', name: '산책길 답사', done: false }];
  touch(work);
  const todo = put(
    mkTask('todo', {
      title: '기간 확인',
      start: addD(TODAY, -42),
      end: addD(TODAY, 42),
      src: { taskId: work.id, subId: 's1' },
      qFixed: true,
      q: '2025-4',
    }),
  );
  const note = put(mkDoc(work.id, null, { title: '메모' }));
  const child = put(
    mkDoc(work.id, note.id, {
      title: '참고',
      body: [{ id: 'b1', t: 't', v: '서울 둘레길' }],
    }),
  );
  render();
  check(projectTasks(project.id).todos[0] === todo, 'Linked task project');
  check(ix().quarters.get('2025-4') === 1, 'Fixed quarter');
  check(urgentSets().today.includes(work), 'Today deadline');
  check(
    $$('.gc [data-d]').length >= 28 && $$('.gc [data-d]').every((day) => day.querySelector('i.plan')),
    'Multi-day task includes adjacent month cells',
  );
  check($('.gc .tdy u'), 'Active deadline marker');

  const search = (value) => {
    const input = $('#q');
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return !!$('#main [data-id="test1"]');
  };
  check(search('지도 산책길 둘레길'), 'Project, subtask and nested document search');
  child.body[0].v = '경의선 숲길';
  wrote(child);
  check(!search('둘레길') && search('숲길'), 'Document edit invalidates search');
  project.name = '여행 목록';
  touch(project);
  check(!search('지도') && search('여행'), 'Project rename invalidates search');
  trash(child);
  check(!search('숲길'), 'Trash hides document');
  restore(child.id, true);
  check(search('숲길'), 'Restore document');
  go({ view: 'project', arg: project.id, item: null }, true);
  check(!ix().searchText.size && $('.prate b').textContent === '0%', 'Initial progress');
  const panelOpen = () =>
    S.route.item === work.id && !S.route.full && !$('#panel').hidden && !!$('#side .task.cur[data-id="test1"]');
  $('.card .next').click();
  check(
    panelOpen() && $('#side .task.cur .tw').getAttribute('aria-expanded') === 'true',
    'Card summary opens panel and expands task tree',
  );
  go({ view: 'work', item: null }, true);
  $('.card [data-a=star]').click();
  check(!S.route.item && work.star, 'Star does not open task');
  $('.card [data-a=star]').click();
  $('.card [data-a=cardDocs]').click();
  check(!S.route.item && $('.card .cd'), 'Document controls still work');
  $('.card > .tt').click();
  check(panelOpen(), 'Work title opens the side panel');
  go({ item: null }, true);
  $('[data-a=layout][data-v=list]').click();
  $('.lrow .meta').click();
  check(panelOpen(), 'List row opens the side panel');
  go({ item: null }, true);
  $('[data-a=layout][data-v=board]').click();
  go({ view: 'project', arg: project.id, item: null }, true);
  setStatus(work, 'done');
  render();
  check($('.prate b').textContent === '100%' && ix().done === 1, 'Completed progress');
  $('.card.done').click();
  check(panelOpen(), 'Completed work is visible in the sidebar');
  go({ view: 'dash', item: null }, true);
  check(!$('.gc .tdy u') && !urgentSets().today.length, 'Removed deadline marker');
  work.pid = null;
  touch(work);
  check(projectTasks('none').todos.includes(todo), 'Linked task follows project change');

  const [a, b] = await Promise.all([getBlob('icon'), getBlob('icon')]);
  check(a && a === b && !S.fileReads.size, 'Share simultaneous preview reads only');
  work.files.push({ id: 'file1', name: '참고사진.png', blob: 'icon', mime: a.type, size: a.size });
  touch(work);
  check(search('참고사진'), 'Attachment search');
  go({ view: 'dash', item: work.id }, true);
  const image = $('#panel img[data-blob="icon"]');
  check(image, 'Attachment thumbnail');
  if (!image.hasAttribute('src'))
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
    });
  await image.decode();
  check(image.naturalWidth > 0 && S.urls.has('icon'), 'Attachment decoded');
  go({ item: null }, true);
  check(!S.urls.size, 'Release unused preview');
  const backup = await writeBackup([...S.items.values()], getBlob);
  check(!S.fileReads.size && !S.urls.size, 'ZIP export released temporary files');
  const result = await unpackBackup(backup, { mkProject, mkTask, mkDoc });
  check(result.blobs.get('icon').size === a.size, 'Attachment retained in ZIP');
  check(await flush(), 'Persist changes');
  const active = await native.read();
  check(await switchData(() => native.replace({ items: [], files: [] }), '복원 테스트'), 'Load empty backup');
  check(ix().works.length === 0 && !search('참고사진'), 'Switched workspace clears indexes');
  go({ view: 'prefs' }, true);
  check($('.bef').textContent.includes('업무 1개, 할 일 1개'), 'Restore point counts');
  await revert();
  check(S.items.size === active.items.length && search('참고사진 숲길'), 'Restored search');
  check((await getBlob('icon')).size === a.size, 'Restored file');
};
