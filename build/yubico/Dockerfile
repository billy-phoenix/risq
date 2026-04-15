# Use an older stable version of Ubuntu as base image
FROM ubuntu:14.04

# Update package list and install required dependencies
RUN apt-get update && apt-get install -y --force-yes \
    debconf \
    software-properties-common \
    supervisor

# Create necessary directories for Apache and Supervisor
RUN mkdir -p /root /var/lock/apache2 /var/run/apache2 /var/log/supervisor

# Copy custom SSL certificates into the container
COPY /build/certs/server.crt /etc/ssl/certs/
COPY /build/certs/server.key /etc/ssl/private/

# Add configuration files for Yubico and Supervisor
ADD /build/yubico/conf/ /root/
ADD /build/yubico/conf/supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# Set up Yubico related selections and repository
RUN debconf-set-selections /root/yubi.seed
RUN add-apt-repository ppa:yubico/stable

# Update package list again after adding the new repository
RUN apt-get update

# Disable the default policy-rc.d script to prevent service starting on install
RUN echo 'exit 0' > /usr/sbin/policy-rc.d

# Install Yubikey KSM and validation tools
RUN apt-get install -y --force-yes yubikey-ksm yubikey-val

# Generate GPG keys based on a predefined configuration
RUN gpg --no-tty --batch --trust-model always --gen-key /root/gpg.conf

# Import existing GPG key for decryption
RUN gpg --no-tty --import default.sec

# Copy the keys file to the root directory
COPY /build/yubico/keys.txt /root/keys.txt

# Encrypt the keys using GPG for secure storage
RUN gpg --no-tty --trust-model always -a -s --encrypt \
    -r $(gpg --no-tty --list-keys | head -n 3 | tail -1 | awk '{print $2}' | cut -d '/' -f2) \
    < /root/keys.txt > /root/encrypted_keys.txt

# Import encrypted keys into Yubikey KSM after starting MySQL
RUN /etc/init.d/mysql start && ykksm-import < /root/encrypted_keys.txt

# Process the decrypted keys and output client configuration
RUN /etc/init.d/mysql start && \
	echo "######### KEYS ###########" && \
	echo "---" && \
	for i in `grep -v ^# /root/keys.txt`; do echo "key`echo $i | cut -d',' -f1`:"; echo "  public_id: `echo $i | cut -d',' -f2`"; echo "  private_id: `echo $i | cut -d',' -f3`";  echo "  secret_key: `echo $i | cut -d',' -f4`"; done; \
	rm -f /root/keys.txt && \
	echo "######## CLIENT ##########" && \
	echo "---\nclient:" && \
	echo "  id:  `ykval-export-clients | cut -d',' -f1`" && \
	echo "  key: `ykval-export-clients | cut -d',' -f4`"

# Expose and Startup
EXPOSE 80
ENTRYPOINT ["/usr/bin/supervisord"]