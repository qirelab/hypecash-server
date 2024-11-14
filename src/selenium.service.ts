// src/selenium.service.ts
import { Injectable } from '@nestjs/common';
import { Builder, By, until, WebDriver } from 'selenium-webdriver';
import * as chrome from 'selenium-webdriver/chrome';

@Injectable()
export class SeleniumService {
  private driver: WebDriver;

  async init() {
    this.driver = await new Builder()
      .forBrowser('chrome')
      .setChromeOptions(new chrome.Options().headless())
      .build();
  }

  async openUrl(url: string) {
    await this.driver.get(url);
  }

  async findElementByCss(selector: string) {
    return await this.driver.findElement(By.css(selector));
  }

  async quit() {
    await this.driver.quit();
  }
}
