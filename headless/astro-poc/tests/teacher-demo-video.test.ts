import assert from 'node:assert/strict';
import { test } from 'node:test';
import { teacherDemoVideo } from '../src/lib/teacherDemoVideo.ts';

const page = new URL('https://www.noamdoronmath.co.il/teachers');

test('recognises common YouTube URLs and constructs a muted player on the privacy-enhanced domain', () => {
  for (const input of [
    'https://youtu.be/jNQXAC9IVRw?si=shared',
    'https://www.youtube.com/watch?v=jNQXAC9IVRw&t=15',
    'https://m.youtube.com/shorts/jNQXAC9IVRw',
    'https://www.youtube-nocookie.com/embed/jNQXAC9IVRw',
  ]) {
    assert.deepEqual(teacherDemoVideo(input, page), {
      provider: 'youtube', src: 'https://www.youtube-nocookie.com/embed/jNQXAC9IVRw?autoplay=1&mute=1&playsinline=1',
    });
  }
});

test('converts Vimeo share and embed URLs and retains unlisted video hashes', () => {
  assert.equal(teacherDemoVideo('https://vimeo.com/123456789', page)?.src,
    'https://player.vimeo.com/video/123456789?autoplay=1&muted=1&dnt=1');
  for (const input of ['https://vimeo.com/123456789/abcde12', 'https://player.vimeo.com/video/123456789?h=abcde12']) {
    assert.equal(teacherDemoVideo(input, page)?.src, 'https://player.vimeo.com/video/123456789?autoplay=1&muted=1&dnt=1&h=abcde12');
  }
});

test('supports signed MP4 URLs and same-origin files, with local HTTP allowed for previews', () => {
  const mp4 = 'https://cdn.example/demo.mp4?token=example';
  assert.deepEqual(teacherDemoVideo(mp4, page), { provider: 'mp4', src: mp4 });
  assert.equal(teacherDemoVideo('/demo.mp4', page)?.src, '/demo.mp4');
  assert.equal(teacherDemoVideo('/demo.mp4', new URL('http://localhost:4321/teachers'))?.src,
    '/demo.mp4');
});

test('empty, unsupported, malformed and non-HTTPS external addresses keep the placeholder', () => {
  for (const input of [undefined, ' ', 'not a URL', 'javascript:alert(1)', 'https://youtube.com/watch?v=bad',
    'https://youtube.com.example/embed/jNQXAC9IVRw', 'https://vimeo.com/settings', 'https://user:pwd@cdn.example/videos/demo.mp4',
    'http://cdn.example/demo.mp4', 'https://example.com/video.webm']) {
    assert.equal(teacherDemoVideo(input, page), undefined);
  }
});
