(function (DB) {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const ui = {
      hud: document.getElementById("hud"),
      hpFill: document.getElementById("hud-hp-fill"),
      hpVal: document.getElementById("hud-hp-val"),
      kiFill: document.getElementById("hud-ki-fill"),
      kiVal: document.getElementById("hud-ki-val"),
      ssjLabel: document.getElementById("hud-ssj-label"),
      ssjFill: document.getElementById("hud-ssj-fill"),
      ssjVal: document.getElementById("hud-ssj-val"),
      formBadge: document.getElementById("hud-form"),
      ssjPrompt: document.getElementById("hud-ssj-prompt"),
      stageTag: document.getElementById("hud-stage"),
      diffBadge: document.getElementById("hud-difficulty"),
      stageName: document.getElementById("hud-stage-name"),
      enemiesCount: document.getElementById("hud-enemies"),
      scoreVal: document.getElementById("hud-score"),
      bestVal: document.getElementById("hud-best"),
      comboBox: document.getElementById("hud-combo"),
      comboNum: document.getElementById("hud-combo-num"),
      goArrow: document.getElementById("hud-go-arrow"),
      bossHud: document.getElementById("hud-boss"),
      bossName: document.getElementById("hud-boss-name"),
      bossFill: document.getElementById("hud-boss-fill"),
      hudSoundBtn: document.getElementById("hud-sound-btn"),
      hudPauseBtn: document.getElementById("hud-pause-btn"),

      menuScreen: document.getElementById("menu-screen"),
      difficultyScreen: document.getElementById("difficulty-screen"),
      howtoScreen: document.getElementById("howto-screen"),
      settingsScreen: document.getElementById("settings-screen"),
      controlsScreen: document.getElementById("controls-screen"),
      controlsStatus: document.getElementById("controls-status"),
      pauseScreen: document.getElementById("pause-screen"),
      gameoverScreen: document.getElementById("gameover-screen"),
      victoryScreen: document.getElementById("victory-screen"),

      stageBanner: document.getElementById("stage-banner"),
      bannerKicker: document.getElementById("banner-kicker"),
      bannerTitle: document.getElementById("banner-title"),
      bannerSub: document.getElementById("banner-sub"),

      gameoverStats: document.getElementById("gameover-stats"),
      victoryStats: document.getElementById("victory-stats"),
      menuHighscore: document.getElementById("menu-highscore"),
      btnMenuSound: document.getElementById("btn-menu-sound"),

      setSfx: document.getElementById("set-sfx"),
      setBgm: document.getElementById("set-bgm"),
      setVol: document.getElementById("set-vol"),
      setDiff: document.getElementById("set-diff"),
      setShake: document.getElementById("set-shake"),
      setTouch: document.getElementById("set-touch"),
      setTouchSize: document.getElementById("set-touch-size"),
      setTouchLayout: document.getElementById("set-touch-layout"),

      touchControls: document.getElementById("touch-controls"),
    };

    DB.Game.init(ui);

    // Main Menu -> Difficulty Selection Flow
    const openDifficultyScreen = (returnTo = "menu") => {
      DB.Game.prevStateBeforeDiff = returnTo;
      ui.menuScreen.classList.add("hidden");
      ui.pauseScreen.classList.add("hidden");
      ui.gameoverScreen.classList.add("hidden");
      ui.victoryScreen.classList.add("hidden");
      ui.difficultyScreen.classList.remove("hidden");
      syncDiffCards();
    };

    const diffCards = document.querySelectorAll("#diff-cards .diff-card");
    const syncDiffCards = () => {
      const cur = DB.Game.settings.difficulty;
      diffCards.forEach((card) => {
        card.classList.toggle("selected", card.dataset.diff === cur);
      });
    };

    diffCards.forEach((card) => {
      card.addEventListener("click", () => {
        DB.Audio.unlock();
        DB.Audio.play("menu");
        DB.Game.updateSetting("difficulty", card.dataset.diff);
        syncDiffCards();
      });
    });

    document.getElementById("btn-start").addEventListener("click", () => {
      DB.Audio.unlock();
      DB.Audio.play("menu");
      openDifficultyScreen("menu");
    });

    document.getElementById("btn-diff-back").addEventListener("click", () => {
      DB.Audio.play("menu");
      ui.difficultyScreen.classList.add("hidden");
      const ret = DB.Game.prevStateBeforeDiff || "menu";
      if (ret === "paused") ui.pauseScreen.classList.remove("hidden");
      else if (ret === "gameover") ui.gameoverScreen.classList.remove("hidden");
      else if (ret === "victory") ui.victoryScreen.classList.remove("hidden");
      else ui.menuScreen.classList.remove("hidden");
    });

    document.getElementById("btn-diff-start").addEventListener("click", () => {
      DB.Audio.unlock();
      DB.Audio.play("menu");
      ui.difficultyScreen.classList.add("hidden");
      DB.Game.startNewGame();
    });

    document.getElementById("btn-howto").addEventListener("click", () => {
      DB.Audio.unlock();
      DB.Audio.play("menu");
      ui.menuScreen.classList.add("hidden");
      ui.howtoScreen.classList.remove("hidden");
    });

    document.getElementById("btn-howto-back").addEventListener("click", () => {
      DB.Audio.play("menu");
      ui.howtoScreen.classList.add("hidden");
      ui.menuScreen.classList.remove("hidden");
    });

    document.getElementById("btn-settings").addEventListener("click", () => {
      DB.Audio.unlock();
      DB.Audio.play("menu");
      DB.Game.prevStateBeforeSettings = "menu";
      ui.menuScreen.classList.add("hidden");
      ui.settingsScreen.classList.remove("hidden");
    });

    document.getElementById("btn-pause-settings").addEventListener("click", () => {
      DB.Audio.play("menu");
      DB.Game.prevStateBeforeSettings = "paused";
      ui.pauseScreen.classList.add("hidden");
      ui.settingsScreen.classList.remove("hidden");
    });

    document.getElementById("btn-settings-back").addEventListener("click", () => {
      DB.Audio.play("menu");
      ui.settingsScreen.classList.add("hidden");
      if (DB.Game.prevStateBeforeSettings === "paused") {
        ui.pauseScreen.classList.remove("hidden");
      } else {
        ui.menuScreen.classList.remove("hidden");
      }
      DB.Game.syncUI();
    });

    const toggleAllSound = () => {
      DB.Audio.unlock();
      const anyOn = DB.Game.settings.sfx || DB.Game.settings.bgm;
      const next = !anyOn;
      DB.Game.updateSetting("sfx", next);
      DB.Game.updateSetting("bgm", next);
      if (next) DB.Audio.play("menu");
    };

    ui.btnMenuSound.addEventListener("click", toggleAllSound);
    ui.hudSoundBtn.addEventListener("click", toggleAllSound);

    // Settings Controls
    ui.setSfx.addEventListener("click", () => {
      DB.Audio.unlock();
      DB.Game.updateSetting("sfx", !DB.Game.settings.sfx);
      DB.Audio.play("menu");
    });

    ui.setBgm.addEventListener("click", () => {
      DB.Audio.unlock();
      DB.Game.updateSetting("bgm", !DB.Game.settings.bgm);
      DB.Audio.play("menu");
    });

    ui.setVol.addEventListener("input", (e) => {
      DB.Audio.unlock();
      DB.Game.updateSetting("volume", Number(e.target.value) / 100);
    });

    ui.setDiff.addEventListener("click", () => {
      DB.Audio.play("menu");
      const order = ["easy", "medium", "hard"];
      const idx = order.indexOf(DB.Game.settings.difficulty);
      const next = order[(idx + 1) % order.length];
      DB.Game.updateSetting("difficulty", next);
      syncDiffCards();
    });

    ui.setShake.addEventListener("click", () => {
      DB.Audio.play("menu");
      DB.Game.updateSetting("shake", !DB.Game.settings.shake);
    });

    ui.setTouch.addEventListener("click", () => {
      DB.Audio.play("menu");
      const order = ["auto", "on", "off"];
      const next = order[(order.indexOf(DB.Game.settings.touch) + 1) % order.length];
      DB.Game.updateSetting("touch", next);
    });

    // ==================== CUSTOMIZE BUTTONS / KEYBINDINGS ====================
    const ACTION_NAMES = {
      left: "Move Left",
      right: "Move Right",
      jump: "Jump",
      punch: "Punch",
      kick: "Kick",
      ki: "Ki Blast",
      kame: "Kamehameha",
      charge: "Charge Ki",
      transform: "Super Saiyan",
      pause: "Pause",
    };

    const bindButtons = document.querySelectorAll("#bind-grid .bind-btn");
    const syncBindLabels = () => {
      const binds = DB.Input.getBindings();
      bindButtons.forEach((btn) => {
        const act = btn.dataset.action;
        btn.classList.remove("listening");
        btn.textContent = DB.Input.formatCode(binds[act]);
      });
      document.querySelectorAll("[data-bind-label]").forEach((el) => {
        const act = el.dataset.bindLabel;
        if (binds[act]) el.textContent = DB.Input.formatCode(binds[act]);
      });
    };

    syncBindLabels();

    let prevBeforeControls = "settings";
    const openControlsScreen = (from) => {
      prevBeforeControls = from;
      ui.settingsScreen.classList.add("hidden");
      ui.howtoScreen.classList.add("hidden");
      ui.controlsScreen.classList.remove("hidden");
      if (ui.controlsStatus) {
        ui.controlsStatus.textContent = "Click any action button below, then press the new key you want to assign.";
        ui.controlsStatus.classList.remove("listening");
      }
      syncBindLabels();
    };

    document.getElementById("btn-open-controls").addEventListener("click", () => {
      DB.Audio.play("menu");
      openControlsScreen("settings");
    });

    document.getElementById("btn-howto-customize").addEventListener("click", () => {
      DB.Audio.play("menu");
      openControlsScreen("howto");
    });

    document.getElementById("btn-controls-back").addEventListener("click", () => {
      DB.Input.cancelCapture();
      DB.Audio.play("menu");
      ui.controlsScreen.classList.add("hidden");
      if (prevBeforeControls === "howto") ui.howtoScreen.classList.remove("hidden");
      else ui.settingsScreen.classList.remove("hidden");
      syncBindLabels();
      DB.Game.syncUI();
    });

    document.getElementById("btn-controls-reset").addEventListener("click", () => {
      DB.Input.cancelCapture();
      DB.Audio.play("menu");
      const defaults = DB.Input.resetBindings();
      DB.Game.updateSetting("keyBindings", defaults);
      DB.Game.updateSetting("touchSize", "normal");
      DB.Game.updateSetting("touchLayout", "standard");
      syncBindLabels();
      if (ui.controlsStatus) {
        ui.controlsStatus.textContent = "Controls reset to defaults!";
        ui.controlsStatus.classList.remove("listening");
      }
    });

    bindButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.dataset.action;
        DB.Audio.play("menu");
        syncBindLabels();
        btn.classList.add("listening");
        btn.textContent = "PRESS KEY...";
        if (ui.controlsStatus) {
          ui.controlsStatus.textContent = `Listening for "${ACTION_NAMES[action] || action}"... press any key.`;
          ui.controlsStatus.classList.add("listening");
        }
        DB.Input.startCapture((code) => {
          const { swappedWith } = DB.Input.rebind(action, code);
          DB.Game.updateSetting("keyBindings", DB.Input.getBindings());
          DB.Audio.play("pickup");
          syncBindLabels();
          if (ui.controlsStatus) {
            ui.controlsStatus.classList.remove("listening");
            if (swappedWith) {
              ui.controlsStatus.textContent = `Bound ${ACTION_NAMES[action]} to [${DB.Input.formatCode(code)}] (swapped with ${ACTION_NAMES[swappedWith]}).`;
            } else {
              ui.controlsStatus.textContent = `Bound ${ACTION_NAMES[action]} to [${DB.Input.formatCode(code)}]!`;
            }
          }
        });
      });
    });

    ui.setTouchSize.addEventListener("click", () => {
      DB.Audio.play("menu");
      const order = ["compact", "normal", "large"];
      const next = order[(order.indexOf(DB.Game.settings.touchSize || "normal") + 1) % order.length];
      DB.Game.updateSetting("touchSize", next);
    });

    ui.setTouchLayout.addEventListener("click", () => {
      DB.Audio.play("menu");
      const next = DB.Game.settings.touchLayout === "lefty" ? "standard" : "lefty";
      DB.Game.updateSetting("touchLayout", next);
    });

    // Pause / Game Over / Victory Actions
    ui.hudPauseBtn.addEventListener("click", () => DB.Game.togglePause());
    document.getElementById("btn-resume").addEventListener("click", () => DB.Game.togglePause());
    document.getElementById("btn-restart").addEventListener("click", () => {
      DB.Audio.play("menu");
      DB.Game.restartCurrentStage();
    });
    document.getElementById("btn-pause-diff").addEventListener("click", () => {
      DB.Audio.play("menu");
      openDifficultyScreen("paused");
    });
    document.getElementById("btn-go-diff").addEventListener("click", () => {
      DB.Audio.play("menu");
      openDifficultyScreen("gameover");
    });
    document.getElementById("btn-vic-diff").addEventListener("click", () => {
      DB.Audio.play("menu");
      openDifficultyScreen("victory");
    });
    document.getElementById("btn-quit").addEventListener("click", () => {
      DB.Audio.play("menu");
      DB.Game.goToMenu();
    });

    document.getElementById("btn-retry").addEventListener("click", () => {
      DB.Audio.play("menu");
      DB.Game.startNewGame();
    });
    document.getElementById("btn-go-menu").addEventListener("click", () => {
      DB.Audio.play("menu");
      DB.Game.goToMenu();
    });

    document.getElementById("btn-play-again").addEventListener("click", () => {
      DB.Audio.play("menu");
      DB.Game.startNewGame();
    });
    document.getElementById("btn-vic-menu").addEventListener("click", () => {
      DB.Audio.play("menu");
      DB.Game.goToMenu();
    });

    // Mobile Touch Controls (pointer events handle touch + mouse cleanly)
    const touchBtns = ui.touchControls.querySelectorAll(".touch-btn");
    touchBtns.forEach((btn) => {
      const action = btn.dataset.action;
      const press = (e) => {
        e.preventDefault();
        btn.classList.add("active");
        DB.Input.setTouch(action, true);
      };
      const release = (e) => {
        e.preventDefault();
        btn.classList.remove("active");
        DB.Input.setTouch(action, false);
      };
      btn.addEventListener("pointerdown", press);
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointercancel", release);
      btn.addEventListener("pointerleave", release);
    });
  });
})(window.DB = window.DB || {});
