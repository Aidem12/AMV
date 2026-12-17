import asyncio
import os

import decky

from backend import settings as stored


# The plugin was called AMV before: its settings are taken over the first time Vitrum starts.
PREVIOUS_FOLDER = "AMV"


class Plugin:
    def _setup(self, settings_dir):
        self.path = os.path.join(settings_dir, "settings.json")
        previous = os.path.join(os.path.dirname(os.path.normpath(settings_dir)), PREVIOUS_FOLDER, "settings.json")
        if not os.path.exists(self.path) and os.path.exists(previous):
            self.settings = stored.load(previous)
            try:
                stored.save(self.path, self.settings)
            except OSError:
                pass
        else:
            self.settings = stored.load(self.path)
        self.lock = asyncio.Lock()

    def _ready(self):
        # At boot the interface can ask before _main has run: the saved settings are read right then,
        # instead of failing and leaving the interface on the defaults.
        if not hasattr(self, "settings"):
            self._setup(decky.DECKY_PLUGIN_SETTINGS_DIR)

    async def _main(self):
        self._ready()
        decky.logger.info("Vitrum ready")

    async def _unload(self):
        pass

    async def get_settings(self):
        self._ready()
        return self.settings

    async def set_settings(self, changes):
        """Applies the changes and answers with all the settings (unknown keys are ignored)."""
        self._ready()
        async with self.lock:
            self.settings = stored.merge(self.settings, changes)
            await asyncio.to_thread(stored.save, self.path, self.settings)
            return self.settings
