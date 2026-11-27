# If creating new db user grant following permissions:

ALTER USER {username} CREATEDB;

GRANT ALL PRIVILEGES ON DATABASE taskvidia TO {username};

\c taskvidia

GRANT ALL PRIVILEGES ON SCHEMA public TO {username};

ALTER SCHEMA public OWNER TO {username}; (optional)
