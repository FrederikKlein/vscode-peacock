import * as assert from 'assert';
import { IPeacockSettings, Commands, starterSetOfFavorites } from '../../models';
import { setupTestSuite, teardownTestSuite, setupTest } from './lib/setup-teardown-test-suite';
import { executeCommand } from './lib/constants';
import { getEnvironmentAwareColor, updateFavoriteColors } from '../../configuration';

suite('Colour commands', () => {
  const originalValues = {} as IPeacockSettings;

  suiteSetup(async () => await setupTestSuite(originalValues));
  suiteTeardown(async () => await teardownTestSuite(originalValues));
  setup(async () => {
    await updateFavoriteColors(starterSetOfFavorites);
    await setupTest();
  });

  test('starter favorites include a burgundy "Fifth" color', () => {
    const fifth = starterSetOfFavorites.find(f => f.name === 'Fifth');
    assert.ok(fifth);
    assert.strictEqual(fifth!.value, '#800020');
  });

  test('Fifth applies the favorite named "Fifth"', async () => {
    await executeCommand(Commands.colorToFifth);
    assert.strictEqual(getEnvironmentAwareColor(), '#800020');
  });

  test('Fifth also accepts a favorite named "Quinary"', async () => {
    await updateFavoriteColors([{ name: 'Quinary', value: '#123456' }]);
    await executeCommand(Commands.colorToFifth);
    assert.strictEqual(getEnvironmentAwareColor(), '#123456');
  });

  test('Activate restores Fifth after Idle', async () => {
    await executeCommand(Commands.colorToFifth);
    await executeCommand(Commands.idle);
    assert.notStrictEqual(getEnvironmentAwareColor(), '#800020');

    await executeCommand(Commands.activate);
    assert.strictEqual(getEnvironmentAwareColor(), '#800020');
  });
});
