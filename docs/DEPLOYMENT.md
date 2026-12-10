# Deploying Meadow's backend and classifier

How the cloud server was set up on 10 December 2026 (CP-76 in [DECISIONS.md](DECISIONS.md)), what each step does and why, and how to look after it. Written for someone who has never run a server. No secrets are in this file or in the repo: they live only in each machine's `.env`.

## The picture

```
phone (APK or Expo Go)
   |  https, port 443
   v
Caddy  (the front door: certificates, https)
   |  plain http, 127.0.0.1:8000, inside the server only
   v
backend  (FastAPI: routing, LLM, Memory Engine, database)
   |  http, 127.0.0.1:8001, inside the server only
   v
classifier  (MentalBERT on the CPU)

backend  --https-->  Supabase (Singapore)  and  OpenAI
```

Only Caddy is reachable from the internet. `127.0.0.1` means "this machine only", so the backend and the classifier cannot be reached from outside even if the firewall were open.

| | |
| --- | --- |
| Provider | IP ServerOne NovaCloud, student credit |
| Plan | GeneralOpt-C2: 2 vCPU, 7.5 GB RAM, no GPU, 18 GB disk, RM86.40 a month |
| Region | Singapore (SGP1a), the same region as the Supabase project, because the backend talks to the database several times for each check-in |
| Operating system | Ubuntu 24.04 LTS |
| Public address | `https://118-107-233-85.sslip.io` |
| Log in | `ssh meadow` from Dylan's laptop (user `ubuntu`, key `~/.ssh/meadow_server`) |
| Where the code is | `/opt/meadow/repo`, a clone of the private repo |

## Words used below

- **SSH**: a secure remote terminal. You type commands on the laptop and they run on the server.
- **SSH key**: a pair of files. The **private key** stays on the laptop (`~/.ssh/meadow_server`, never shared or committed); the **public key** (`.pub`) is given to the server. The server lets in only whoever holds the matching private key, so there is no password to guess.
- **root and sudo**: `root` is the all-powerful admin account. We never log in as it; the `ubuntu` user borrows admin rights for one command at a time with `sudo`.
- **Firewall**: a list of which network doors (ports) are open. 22 is SSH, 80 is http, 443 is https.
- **systemd**: Ubuntu's service manager. It starts programs at boot, restarts them if they crash, and keeps their logs.
- **Reverse proxy (Caddy)**: a program at the front door that receives every request and passes it to the right program inside. Caddy also gets the https certificate.
- **https certificate**: proof, signed by a trusted authority (Let's Encrypt, free), that the address really belongs to this server. Phones refuse https without one.
- **sslip.io**: a free naming service. `118-107-233-85.sslip.io` always points at `118.107.233.85`, the IP written in the name, so no domain or DNS set-up is needed. If the server's IP ever changes, the address changes too, and the APK has to be rebuilt.
- **Deploy key**: an SSH key that lets this one server read this one GitHub repo, and nothing else.
- **venv**: a private folder of Python packages for one service (`.venv`), so the two services cannot clash.

## How it was set up

Commands run on the server unless the step says "on the laptop". `$` lines are what was typed.

### 1. Create the server (IP ServerOne console)

Launch Instance with the plan, region and image above, the 18 GB disk, the public network on, and the security group toggles **HTTP/S on, SSH on, ICMP on, Remote Desktop off**. The security group is the provider's own firewall, in front of the server's.

The public key was imported rather than generated in the console, so the private key was only ever on the laptop. It was made on the laptop with:

```bash
$ ssh-keygen -t ed25519 -f ~/.ssh/meadow_server -N "" -C "meadow-server"   # on the laptop
```

`ed25519` is a modern key type; `-N ""` means no passphrase, so anyone with the file can log in. Keep it on the laptop only.

Ubuntu cloud images have no password for `ubuntu`, so the console's `login:` prompt cannot be used. Log in from the laptop instead:

```bash
$ ssh -i ~/.ssh/meadow_server ubuntu@118.107.233.85    # on the laptop
```

The shortcut in the laptop's `~/.ssh/config` turns this into `ssh meadow`:

```
Host meadow
    HostName 118.107.233.85
    User ubuntu
    IdentityFile ~/.ssh/meadow_server
    IdentitiesOnly yes
```

### 2. Update Ubuntu

```bash
$ sudo apt-get update && sudo apt-get -y upgrade
$ sudo systemctl reboot
```

`apt` is Ubuntu's package installer; `update` fetches the list of new versions, `upgrade` installs them. The reboot loads the updated system. Ubuntu also installs security updates by itself every day (`unattended-upgrades`, on by default).

### 3. Lock down SSH

Password login was already off on this image (checked with `sudo sshd -T | grep passwordauthentication`). Root login was turned off as well:

```bash
$ echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-meadow.conf
$ sudo sshd -t && sudo systemctl reload ssh
```

`sshd -t` tests the settings before reloading, so a typo cannot lock you out.

### 4. Turn on the firewall

```bash
$ sudo ufw allow OpenSSH
$ sudo ufw allow 80/tcp
$ sudo ufw allow 443/tcp
$ sudo ufw enable
$ sudo ufw status
```

`ufw` ("uncomplicated firewall") blocks every port not allowed. SSH is allowed **before** enabling, or the connection would be cut. Ports 8000 and 8001 stay closed: only Caddy faces the internet.

### 5. Cap the logs

```bash
$ sudo mkdir -p /etc/systemd/journald.conf.d
$ printf "[Journal]\nSystemMaxUse=200M\n" | sudo tee /etc/systemd/journald.conf.d/10-meadow.conf
$ sudo systemctl restart systemd-journald
```

The disk is 18 GB, so the system log may use at most 200 MB.

### 6. Install git, Python 3.13 and Caddy

```bash
$ sudo apt-get install -y git software-properties-common
$ sudo add-apt-repository -y ppa:deadsnakes/ppa
$ sudo apt-get install -y python3.13 python3.13-venv
```

Ubuntu 24.04 ships Python 3.12; the laptop uses 3.13. The **deadsnakes PPA** is a well-known extra package source with newer Python versions, so both machines run the same Python.

Caddy comes from its own official package source:

```bash
$ sudo apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
$ curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
$ curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt | sudo tee /etc/apt/sources.list.d/caddy-stable.list
$ sudo apt-get update && sudo apt-get install -y caddy
```

The `gpg.key` lets apt check that every Caddy package really comes from Caddy.

### 7. A user for the services, and the code

```bash
$ sudo useradd --system --create-home --home-dir /opt/meadow --shell /usr/sbin/nologin meadow
$ sudo -u meadow ssh-keygen -t ed25519 -N "" -C "meadow-server deploy key" -f /opt/meadow/.ssh/id_ed25519
$ sudo cat /opt/meadow/.ssh/id_ed25519.pub
```

The services run as `meadow`, a user that cannot log in and has no admin rights, so a bug in the backend cannot change the rest of the server. Its public key was added on GitHub under the repo's **Settings, Deploy keys**, with write access off. Then:

```bash
$ sudo -u meadow sh -c "cd /opt/meadow && git clone git@github.com:dylanyeojy/meadow.git repo"
```

The server always runs what is **pushed** to GitHub, not what is on the laptop.

### 8. The classifier

```bash
$ cd /opt/meadow/repo/classifier            # as the meadow user
$ python3.13 -m venv .venv
$ .venv/bin/pip install --no-cache-dir torch==2.11.0 --index-url https://download.pytorch.org/whl/cpu
$ grep -v extra-index-url requirements.txt > /tmp/req-cpu.txt
$ .venv/bin/pip install --no-cache-dir -r /tmp/req-cpu.txt
```

`requirements.txt` asks for PyTorch's CUDA (NVIDIA GPU) build, which is several GB and useless without a GPU. Installing the CPU build first, then the file without its CUDA line, keeps the committed file unchanged. `--no-cache-dir` stops pip keeping a second copy of every download on the small disk.

The model weights are not in git. They were downloaded at the exact revision the laptop has, without the duplicate `.bin` copy:

```python
from huggingface_hub import snapshot_download
snapshot_download("ourafla/mental-health-bert-finetuned",
                  revision="40c69723bb059a2971d5545dd4fdaff0c5f82250",
                  local_dir="models/mental-health-bert-finetuned",
                  ignore_patterns=["*.bin"])
```

`sha256sum` of every file matched the laptop's copy, so the server runs the same model as the RQ1 evaluation. No `classifier/.env` is needed on the server, which keeps `LOG_RESULTS` off.

### 9. The backend

```bash
$ scp backend/.env meadow:~/backend.env      # on the laptop: the secrets go laptop to server, never through chat or git
$ sudo install -o meadow -g meadow -m 600 ~/backend.env /opt/meadow/repo/backend/.env && rm ~/backend.env
$ sudo sed -i "s/^LOG_PROMPTS=.*/LOG_PROMPTS=false/" /opt/meadow/repo/backend/.env
$ cd /opt/meadow/repo/backend               # as the meadow user
$ python3.13 -m venv .venv
$ .venv/bin/pip install --no-cache-dir -r requirements.lock
```

`-m 600` makes the `.env` readable by `meadow` only. `KEY_ENCRYPTION_KEY` must stay the same as the laptop's: both use one Supabase database, and every stored OpenAI key was encrypted with it. `LOG_PROMPTS` is off because it prints journal text into the logs. `CLASSIFIER_URL` is `http://127.0.0.1:8001`. `requirements.lock` pins every package version, so the server gets exactly what the tests ran against.

### 10. The services

The unit files are in the repo, [deploy/meadow-classifier.service](../deploy/meadow-classifier.service) and [deploy/meadow-backend.service](../deploy/meadow-backend.service). Each says which user runs it, which folder it runs in, the command (uvicorn on `127.0.0.1`), and `Restart=on-failure`.

```bash
$ sudo cp deploy/meadow-*.service /etc/systemd/system/
$ sudo systemctl daemon-reload
$ sudo systemctl enable --now meadow-classifier meadow-backend
```

`enable` starts them at every boot; `--now` starts them straight away.

### 11. Caddy

[deploy/Caddyfile](../deploy/Caddyfile) is four lines: the address, and `reverse_proxy 127.0.0.1:8000`.

```bash
$ sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
$ sudo systemctl reload caddy
```

On reload, Caddy asked Let's Encrypt for a certificate, proved it controls the address, and got one within seconds. It renews it by itself before it expires.

### 12. Checks, 10 December 2026

| Check | Result |
| --- | --- |
| `https://118-107-233-85.sslip.io/health` from the laptop | `{"status":"ok"}` in 0.23 s |
| Classifier `/health` on the server | `"model_loaded": true, "device": "cpu"` |
| Ports 8000 and 8001 from outside | Unreachable |
| Classifier speed on the CPU | 13 words 0.07 s, 92 words 0.18 s, 414 words 0.60 s, 1,035 words 1.35 s; the backend allows 5 s |
| Backend tests on the server | 312 passed |
| CPU against the laptop GPU, all 100 RQ1 entries | Same label, chunk count and threshold side for all 100; largest probability difference 7.4 x 10^-6 (`classifier/evaluation/results/device-comparison.json`) |
| Reboot | Services back by themselves, same IP |

## Looking after it

**Update the server after pushing from the laptop:**

```bash
$ ssh meadow
$ sudo -u meadow git -C /opt/meadow/repo pull
$ sudo systemctl restart meadow-classifier meadow-backend
```

If `requirements.lock` or `requirements.txt` changed, reinstall first (steps 8 and 9). If the unit files or the Caddyfile changed, copy them again (steps 10 and 11).

**Is it working?**

```bash
$ systemctl status meadow-backend meadow-classifier caddy
$ curl -s 127.0.0.1:8001/health            # the classifier, from the server
$ curl -s https://118-107-233-85.sslip.io/health   # from anywhere
```

**Logs:**

```bash
$ sudo journalctl -u meadow-backend -n 50        # the last 50 lines
$ sudo journalctl -u meadow-backend -f           # follow live; Ctrl+C to stop
$ sudo journalctl -u caddy -n 50
```

**Change a secret:** edit `/opt/meadow/repo/backend/.env` with `sudo -u meadow nano ...`, then restart the backend. Never change `KEY_ENCRYPTION_KEY`.

**Stopping the server to save credit:** the services start by themselves at boot. Check with IP ServerOne first whether a stopped instance is still billed, and whether the IP stays the same, because the APK has the address built in. Leave it running from the dry run to the demo on 7 January 2027, and while Dr Tan or the markers may use the app.

**Fallback for the demo:** the backend and classifier on the laptop, the phone on the laptop's hotspot, with Expo Go.
