# Install the SpellingHive daemon as a service on the system

sudo install -m 644 ./spellinghive.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now spellinghive
