CREATE TABLE IF NOT EXISTS execution_runs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  job_id CHAR(36) NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  language VARCHAR(50) NOT NULL,
  code MEDIUMTEXT NOT NULL,
  stdin MEDIUMTEXT NOT NULL,
  status VARCHAR(50) NOT NULL,
  result_status VARCHAR(50) NOT NULL,
  stdout MEDIUMTEXT NOT NULL,
  stderr MEDIUMTEXT NOT NULL,
  exit_code INT NULL,
  `signal` VARCHAR(50) NULL,
  duration_ms INT UNSIGNED NULL,
  error_message TEXT NULL,
  created_at DATETIME(3) NOT NULL,
  started_at DATETIME(3) NULL,
  finished_at DATETIME(3) NULL,
  updated_at DATETIME(3) NOT NULL,
  persisted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY execution_runs_job_id_unique (job_id),
  KEY execution_runs_user_id_created_at_index (user_id, created_at),
  KEY execution_runs_result_status_index (result_status),
  CONSTRAINT execution_runs_user_id_foreign
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
