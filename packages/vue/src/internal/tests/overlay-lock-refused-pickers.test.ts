// @vitest-environment jsdom
import { pickers, stubLockEnvironment } from './overlay-lock-fixtures';
import { testRefusedOpening } from './overlay-lock-refused-cases';

stubLockEnvironment();
testRefusedOpening(pickers);
