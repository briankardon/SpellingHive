# Install the SpellingHive daemon as a service on the system

sudo install -m 644 ./spellinghive.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now spellinghive

instructions=$(cat <<'EOF'
Now register reverse proxy with Caddy, by adding to /etc/caddy/Caddyfile:

handle_path /hive/* {
    reverse_proxy localhost:8123 {
        header_up X-Forwarded-Prefix /SpellingHive
    }
}

Then run:

sudo systemctl reload caddy

EOF
)

echo "$instructions"
