// @vitest-environment jsdom
import { testLockClose } from './lock-close-cases';
import { lists } from './lock-close-fixtures';
import { stubLockEnvironment } from './lock-close-hooks';

stubLockEnvironment();
testLockClose(lists);
