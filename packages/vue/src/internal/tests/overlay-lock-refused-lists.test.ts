// @vitest-environment jsdom
import { lists, stubLockEnvironment } from './overlay-lock-fixtures';
import { testRefusedOpening } from './overlay-lock-refused-cases';

stubLockEnvironment();
testRefusedOpening(lists);
