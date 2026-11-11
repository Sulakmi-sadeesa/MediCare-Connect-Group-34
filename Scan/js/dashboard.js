
const sidebar = document.getElementById('sidebar');
const toggle = document.getElementById('sidebarToggle');
const main = document.querySelector('.main');
const toast = document.getElementById('toast');

// Notification function
function notify(message) {

    toast.textContent = message;
    toast.classList.add('show');

    clearTimeout(notify.timer);

    notify.timer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2600);
}

// Sidebar open and close
toggle.addEventListener('click', () => {

    if (window.innerWidth <= 760) {

        sidebar.classList.toggle('open');

    } else {

        sidebar.classList.toggle('closed');
        main.classList.toggle('expanded');

    }

});

// Sidebar navigation active state
document.querySelectorAll('.sidebar nav a').forEach(link => {

    link.addEventListener('click', () => {

        document.querySelectorAll('.sidebar nav a')
            .forEach(item => item.classList.remove('active'));

        link.classList.add('active');

        if (window.innerWidth <= 760) {
            sidebar.classList.remove('open');
        }

    });

});

// Resume examination
document.getElementById('resumeExam')
    .addEventListener('click', () => {

        notify('Opening current examination...');

    });

// Reporting status
document.getElementById('reviewStatus')
    .addEventListener('click', () => {

        notify('2 studies are awaiting clinical review.');

    });

// Sign out
document.getElementById('signOut')
    .addEventListener('click', event => {

        event.preventDefault();

        notify('Demo sign-out action. Connect your authentication system.');

    });

// Table action buttons
document.querySelectorAll('.table-action')
    .forEach(button => {

        button.addEventListener('click', () => {

            notify(button.textContent.trim() + ' selected.');

        });

    });

// Search patients
document.getElementById('globalSearch')
    .addEventListener('input', event => {

        const term = event.target.value.trim().toLowerCase();

        document.querySelectorAll('#scanRows tr')
            .forEach(row => {

                row.hidden =
                    term !== '' &&
                    !row.textContent.toLowerCase().includes(term);

            });

    });

// Responsive sidebar
window.addEventListener('resize', () => {

    if (window.innerWidth > 760) {
        sidebar.classList.remove('open');
    }

});
