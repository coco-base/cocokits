// @vitest-environment jsdom
import { testLockClose } from './overlay-lock-cases';
import { pickers, stubLockEnvironment } from './overlay-lock-fixtures';

stubLockEnvironment();
testLockClose(pickers);
