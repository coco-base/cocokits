// @vitest-environment jsdom
import { testRefusedOpening } from './lock-refused-opening-cases';
import { pickers } from './lock-close-fixtures';
import { stubLockEnvironment } from './lock-close-hooks';

stubLockEnvironment();
testRefusedOpening(pickers);
