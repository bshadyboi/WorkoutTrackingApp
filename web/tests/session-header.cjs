const fs=require('node:fs'),assert=require('node:assert/strict');
const logger=fs.readFileSync('src/app/(app)/train/[dayId]/WorkoutLogger.tsx','utf8');
const css=fs.readFileSync('src/app/globals.css','utf8');
const header=logger.slice(logger.indexOf('className="session-overview"'),logger.indexOf('{prToast ?'));
assert.match(header,/session-title-row/);assert.match(header,/session-timing-row/);assert.match(header,/session-progress-row/);assert.match(header,/onClick=\{requestFinish\}/);assert.match(header,/onClick=\{requestLeave\}/);assert.match(header,/NT Modified Bro Split/);assert.match(css,/grid-template-columns: 44px minmax\(0,1fr\) auto/);assert.match(css,/\.session-title-copy \.session-program-badge[^}]*white-space: nowrap/);assert.doesNotMatch(css,/session-header > div:first-child > div/);console.log('Compact session header layout guards passed.');
