import { OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { getAllApiConfigs } from '@/libs/supabase/queries/content-api-configs';
import { registerHealthPaths } from '@/libs/openapi/schemas/health.schema';
import { registerFormPaths } from '@/libs/openapi/schemas/form.schema';
import { registerBlogPaths } from '@/libs/openapi/schemas/blog.schema';
import { registerUserPaths } from '@/libs/openapi/schemas/user.schema';

const TYPED_SLUGS: Record<string, (reg: OpenAPIRegistry) => void> = {
  blog: registerBlogPaths,
  users: registerUserPaths,
};

export async function buildDynamicOpenApiSpec(baseUrl = 'http://localhost:3001') {
  const reg = new OpenAPIRegistry();

  reg.registerComponent('securitySchemes', 'ApiKeyAuth', {
    type: 'apiKey',
    in: 'header',
    name: 'X-API-Key',
    description: '.env.local의 INTERNAL_API_KEY 값',
  });

  registerHealthPaths(reg);
  registerFormPaths(reg); // 정적 경로: config 토글과 무관하게 항상 노출

  const configs = await getAllApiConfigs();
  for (const config of configs) {
    if (!config.is_enabled) continue;
    const registerFn = TYPED_SLUGS[config.resource_slug];
    if (registerFn) {
      registerFn(reg);
    }
  }

  const generator = new OpenApiGeneratorV31(reg.definitions);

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
