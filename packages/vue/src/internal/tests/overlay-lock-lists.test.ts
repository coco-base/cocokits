// @vitest-environment jsdom
import { testLockClose } from './overlay-lock-cases';
import { lists, stubLockEnvironment } from './overlay-lock-fixtures';

stubLockEnvironment();
testLockClose(lists);
