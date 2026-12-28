import { OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { registry } from '@/libs/openapi/registry';
import { registerHealthPaths } from '@/libs/openapi/schemas/health.schema';
import { registerFormPaths } from '@/libs/openapi/schemas/form.schema';
import { registerBlogPaths } from '@/libs/openapi/schemas/blog.schema';

export function buildOpenApiSpec(baseUrl = 'http://localhost:3001') {
  registry.registerComponent('securitySchemes', 'ApiKeyAuth', {
    type: 'apiKey',
    in: 'header',
    name: 'X-API-Key',
    description: '.env.local의 INTERNAL_API_KEY 값',
  });

  registerHealthPaths(registry);
  registerFormPaths(registry);
  registerBlogPaths(registry);

  const generator = new OpenApiGeneratorV31(registry.definitions);

  return generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'stelion_seokman',
      version: '1.0.0',
      description: 'stelion_seokman 관리자 CMS의 REST API 문서입니다.',
    },
    tags: [
      { name: 'Health', description: '서버 상태' },
      { name: 'Auth', description: '폼 빌더 로그인 (Supabase 계정)' },
      { name: 'Forms', description: '폼 빌더: 폼 구성, 공개 조회, 응답 제출·관리' },
      { name: 'Blog', description: '발행된 블로그 포스트' },
      { name: 'Users', description: '유저' },
    ],
    servers: [
      { url: baseUrl, description: 'API Server' },
    ],
  });
}
