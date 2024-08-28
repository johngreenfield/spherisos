function toggleModal(id) {
    document.querySelector('.modal' + id).classList.toggle('hidden');
    document.body.classList.toggle('dim');
}

function toggleFullScreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }

(function () {
    let term = new Terminal('container');
    term.initFS(); //false, 1024 * 1024

    if (document.location.hash) {
        let theme = document.location.hash.substring(1).split('=')[1];
        term.setTheme(theme);
    } else if (localStorage.theme) {
        term.setTheme(localStorage.theme);
    }

    document.body.addEventListener('keydown', function (e) {
        let currentModal = document.querySelector('.modal:not(.hidden)');
        if(currentModal == null) {
            currentModal = '#help';
        } else {
            currentModal = '#' + currentModal.id;
        }
        if (e.key === "Escape") { // Esc
            toggleModal(currentModal);
            e.stopPropagation();
            e.preventDefault();
        }
    }, false);

    // Setup the DnD listeners for file drop.
    document.body.addEventListener('dragenter', function (e) {
        e.stopPropagation();
        e.preventDefault();
        this.classList.add('dropping');
    }, false);

    document.body.addEventListener('dragover', function (e) {
        e.stopPropagation();
        e.preventDefault();
    }, false);

    document.body.addEventListener('dragleave', function (e) {
        this.classList.remove('dropping');
    }, false);

    document.body.addEventListener('drop', function (e) {
        e.stopPropagation();
        e.preventDefault();
        this.classList.remove('dropping');
        term.addDroppedFiles(e.dataTransfer.files);
        term.output('<div>File(s) added!</div>');
    }, false);

    // In-app Install
    // Initialise deferredPrompt for use later to show browser install prompt.
    let deferredPrompt;

    window.addEventListener('beforeinstallprompt', (e) => {
        // Prevent the mini-infobar from appearing on mobile
        e.preventDefault();
        // Stash the event so it can be triggered later.
        deferredPrompt = e;
        // Optionally, send analytics event that PWA install promo was shown.
        console.log("'beforeinstallprompt' event was fired.");
    });

    // Store buttonInstall
    let buttonInstall = document.getElementById('buttonInstall');

    buttonInstall.addEventListener('click', async () => {
        // Show the install prompt
        deferredPrompt.prompt();
        // Wait for the user to respond to the prompt
        const { outcome } = await deferredPrompt.userChoice;
        // Optionally, send analytics event with outcome of user choice
        console.log(`User response to the install prompt: ${outcome}`);
        // We've used the prompt and can't use it again, throw it away
        deferredPrompt = null;
      });

      window.addEventListener('appinstalled', () => {
        // Hide the app-provided install promotion
        // hideInstallPromotion();
        // TODO: close modal window
        // Clear the deferredPrompt so it can be garbage collected
        deferredPrompt = null;
        // Optionally, send analytics event to indicate successful install
        console.log('PWA was installed');
      });
})();