import asyncio
import os

import decky

from backend import settings as stored


class Plugin:
    def _setup(self, settings_dir):
        self.path = os.path.join(settings_dir, "settings.json")
        self.settings = stored.load(self.path)
        self.lock = asyncio.Lock()

    async def _main(self):
        self._setup(decky.DECKY_PLUGIN_SETTINGS_DIR)
        decky.logger.info("AMV ready")

    async def _unload(self):
        pass

    async def get_settings(self):
        return self.settings

    async def set_settings(self, changes):
        """Applies the changes and answers with all the settings (unknown keys are ignored)."""
        async with self.lock:
            self.settings = stored.merge(self.settings, changes)
            await asyncio.to_thread(stored.save, self.path, self.settings)
            return self.settings
