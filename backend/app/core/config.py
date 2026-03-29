from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Zabbix Playground API"
    app_env: str = "local"

    mysql_host: str = "mysql"
    mysql_port: int = 3306
    mysql_user: str = "appuser"
    mysql_password: str = "apppassword"
    mysql_database: str = "appdb"

    zabbix_url: str = "http://zabbix-web-nginx:8080/api_jsonrpc.php"
    zabbix_user: str = "Admin"
    zabbix_password: str = "zabbix"

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )


settings = Settings()
